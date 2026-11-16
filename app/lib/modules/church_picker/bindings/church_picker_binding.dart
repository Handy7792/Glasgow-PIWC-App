import 'package:get/get.dart';
import '../controllers/church_picker_controller.dart';

class ChurchPickerBinding extends Bindings {
  @override
  void dependencies() {
    Get.lazyPut<ChurchPickerController>(() => ChurchPickerController());
  }
}
