import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:get/get.dart';

import '../../../config/routes/app_pages.dart';
import '../../../config/themes/app_theme.dart';
import '../../../core/services/church_service.dart';
import '../../../core/utils/helpers.dart';
import '../../../data/models/church_model.dart';
import 'church_picker_view.dart';

/// What "change church" opens: the picker for members with access to all
/// churches, otherwise a sheet to request a change (members choose once).
class ChurchSwitcher {
  ChurchSwitcher._();

  static Future<void> open(BuildContext context) async {
    final service = Get.find<ChurchService>();
    if (service.allChurchesAccess.value) {
      return ChurchPickerView.showModal(context);
    }
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const ChangeChurchSheet(),
    );
  }
}

class ChangeChurchSheet extends StatefulWidget {
  const ChangeChurchSheet({super.key});

  @override
  State<ChangeChurchSheet> createState() => _ChangeChurchSheetState();
}

class _ChangeChurchSheetState extends State<ChangeChurchSheet> {
  final _service = Get.find<ChurchService>();
  final _reason = TextEditingController();
  List<ChurchModel> _churches = [];
  ChurchModel? _selected;
  bool _loadingChurches = true;
  bool _sending = false;

  @override
  void initState() {
    super.initState();
    _service.syncWithServer();
    _loadChurches();
  }

  @override
  void dispose() {
    _reason.dispose();
    super.dispose();
  }

  Future<void> _loadChurches() async {
    final list = await _service.fetchChurches();
    if (!mounted) return;
    setState(() {
      _churches = list.where((c) => c.id != _service.activeChurch?.id).toList();
      _loadingChurches = false;
    });
  }

  Future<void> _sendChange() async {
    final to = _selected;
    if (to == null) {
      Helpers.showWarning('Please choose the church you want to move to.');
      return;
    }
    setState(() => _sending = true);
    final result = await _service.requestChange(to, reason: _reason.text);
    if (!mounted) return;
    setState(() => _sending = false);
    if (result.ok) {
      _reason.clear();
      Helpers.showSuccess(result.message);
    } else {
      Helpers.showError(result.message);
    }
  }

  Future<void> _askAllChurches() async {
    final reason = TextEditingController();
    final send = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Access to all churches'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Ask to switch between every church in the app. '
              'The church office reviews each request.',
            ),
            SizedBox(height: 12.h),
            TextField(
              controller: reason,
              maxLength: 500,
              maxLines: 3,
              decoration: const InputDecoration(
                hintText: 'Why do you need access? (e.g. your ministry role)',
                border: OutlineInputBorder(),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Send request')),
        ],
      ),
    );
    final text = reason.text;
    reason.dispose();
    if (send != true || !mounted) return;
    setState(() => _sending = true);
    final result = await _service.requestAllChurches(reason: text);
    if (!mounted) return;
    setState(() => _sending = false);
    result.ok ? Helpers.showSuccess(result.message) : Helpers.showError(result.message);
  }

  Future<void> _cancel(ChurchRequestModel request) async {
    setState(() => _sending = true);
    final ok = await _service.cancelRequest(request.id);
    if (!mounted) return;
    setState(() => _sending = false);
    ok ? Helpers.showSuccess('Request cancelled.') : Helpers.showError('Could not cancel the request.');
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final muted = theme.textTheme.bodyMedium?.color?.withValues(alpha: 0.65);

    return Container(
      constraints: BoxConstraints(maxHeight: MediaQuery.of(context).size.height * 0.9),
      decoration: BoxDecoration(
        color: theme.scaffoldBackgroundColor,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
      ),
      padding: EdgeInsets.fromLTRB(20.w, 12.h, 20.w, 20.h + MediaQuery.of(context).viewInsets.bottom),
      child: SafeArea(
        top: false,
        child: SingleChildScrollView(
          child: Obx(() {
            final church = _service.activeChurch;
            final pendingChange = _service.pendingOf('change');
            final pendingAll = _service.pendingOf('all_access');
            final isMember = _service.canSendRequests.value;

            return Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Center(
                  child: Container(
                    width: 40.w,
                    height: 4.h,
                    decoration: BoxDecoration(
                      color: theme.dividerColor,
                      borderRadius: BorderRadius.circular(2.r),
                    ),
                  ),
                ),
                SizedBox(height: 16.h),
                Text('Change church', style: TextStyle(fontSize: 20.sp, fontWeight: FontWeight.bold)),
                SizedBox(height: 8.h),
                Text(
                  'You are part of ${church?.name ?? 'your church'}. '
                  'To move to another church, send a request and the church office will review it.',
                  style: TextStyle(fontSize: 14.sp, color: muted, height: 1.4),
                ),
                SizedBox(height: 20.h),
                if (!isMember)
                  _GuestPrompt(muted: muted)
                else if (pendingChange != null)
                  _PendingCard(
                    text: 'Your request to move to ${pendingChange.toChurchName ?? 'another church'} '
                        'is waiting for approval. We will notify you.',
                    onCancel: _sending ? null : () => _cancel(pendingChange),
                  )
                else ..._requestForm(theme),
                if (isMember) ...[
                  SizedBox(height: 24.h),
                  Divider(color: theme.dividerColor),
                  SizedBox(height: 8.h),
                  if (pendingAll != null)
                    _PendingCard(
                      text: 'Your request for access to all churches is waiting for approval.',
                      onCancel: _sending ? null : () => _cancel(pendingAll),
                    )
                  else
                    TextButton.icon(
                      onPressed: _sending ? null : _askAllChurches,
                      icon: const Icon(Icons.public),
                      label: const Text('Need to see all churches? Request access'),
                    ),
                ],
              ],
            );
          }),
        ),
      ),
    );
  }

  List<Widget> _requestForm(ThemeData theme) => [
        Text('Move to', style: TextStyle(fontSize: 14.sp, fontWeight: FontWeight.w600)),
        SizedBox(height: 8.h),
        _loadingChurches
            ? const Center(child: CircularProgressIndicator())
            : DropdownButtonFormField<ChurchModel>(
                initialValue: _selected,
                isExpanded: true,
                hint: const Text('Choose a church'),
                decoration: const InputDecoration(border: OutlineInputBorder()),
                items: _churches
                    .map((c) => DropdownMenuItem(
                          value: c,
                          child: Text(
                            c.city != null && c.city!.isNotEmpty ? '${c.name} (${c.city})' : c.name,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ))
                    .toList(),
                onChanged: (c) => setState(() => _selected = c),
              ),
        SizedBox(height: 16.h),
        TextField(
          controller: _reason,
          maxLength: 500,
          maxLines: 3,
          decoration: const InputDecoration(
            labelText: 'Reason (optional)',
            hintText: 'e.g. I have moved to Glasgow',
            border: OutlineInputBorder(),
          ),
        ),
        SizedBox(height: 8.h),
        SizedBox(
          width: double.infinity,
          child: ElevatedButton(
            onPressed: _sending ? null : _sendChange,
            style: ElevatedButton.styleFrom(
              backgroundColor: AppTheme.primaryColor,
              padding: EdgeInsets.symmetric(vertical: 14.h),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
            ),
            child: _sending
                ? SizedBox(
                    width: 20.w,
                    height: 20.w,
                    child: const CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                  )
                : Text(
                    'Send request',
                    style: TextStyle(color: Colors.white, fontSize: 16.sp, fontWeight: FontWeight.bold),
                  ),
          ),
        ),
      ];
}

class _GuestPrompt extends StatelessWidget {
  const _GuestPrompt({required this.muted});
  final Color? muted;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          padding: EdgeInsets.all(14.w),
          decoration: BoxDecoration(
            color: AppTheme.primaryColor.withValues(alpha: 0.08),
            borderRadius: BorderRadius.circular(14.r),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(Icons.person_add_alt_1, color: AppTheme.primaryColor, size: 22.w),
              SizedBox(width: 12.w),
              Expanded(
                child: Text(
                  'Create a free account to send a request, so the church office knows who is asking.',
                  style: TextStyle(fontSize: 14.sp, height: 1.4),
                ),
              ),
            ],
          ),
        ),
        SizedBox(height: 16.h),
        SizedBox(
          width: double.infinity,
          child: ElevatedButton(
            onPressed: () {
              Get.back();
              Get.toNamed(AppRoutes.REGISTER);
            },
            style: ElevatedButton.styleFrom(
              backgroundColor: AppTheme.primaryColor,
              padding: EdgeInsets.symmetric(vertical: 14.h),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
            ),
            child: Text(
              'Create an account',
              style: TextStyle(color: Colors.white, fontSize: 16.sp, fontWeight: FontWeight.bold),
            ),
          ),
        ),
        Center(
          child: TextButton(
            onPressed: () {
              Get.back();
              Get.toNamed(AppRoutes.LOGIN);
            },
            child: const Text('I already have an account'),
          ),
        ),
      ],
    );
  }
}

class _PendingCard extends StatelessWidget {
  const _PendingCard({required this.text, this.onCancel});
  final String text;
  final VoidCallback? onCancel;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: Colors.amber.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(14.r),
        border: Border.all(color: Colors.amber.withValues(alpha: 0.4)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(Icons.hourglass_top_rounded, color: Colors.amber.shade700, size: 20.w),
              SizedBox(width: 10.w),
              Expanded(child: Text(text, style: TextStyle(fontSize: 14.sp, height: 1.4))),
            ],
          ),
          Align(
            alignment: Alignment.centerRight,
            child: TextButton(onPressed: onCancel, child: const Text('Cancel request')),
          ),
        ],
      ),
    );
  }
}
