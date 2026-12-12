class LatestSermonModel {
  final String id;
  final String series;
  final String title;
  final String preacher;
  final String duration;
  final String? thumbnailUrl;
  final DateTime? date;

  LatestSermonModel({
    required this.id,
    required this.series,
    required this.title,
    required this.preacher,
    required this.duration,
    this.thumbnailUrl,
    this.date,
  });

  factory LatestSermonModel.fromJson(Map<String, dynamic> json) {
    String formattedDuration = '';
    final seconds = num.tryParse('${json['duration_seconds'] ?? ''}')?.toInt();
    if (seconds != null && seconds > 0) {
      final hours = seconds ~/ 3600;
      final minutes = (seconds % 3600) ~/ 60;
      formattedDuration = hours > 0
          ? (minutes > 0 ? '${hours}h ${minutes}min' : '${hours}h')
          : '${minutes < 1 ? 1 : minutes} min';
    }
    return LatestSermonModel(
      id: json['_id'] ?? json['id'] ?? '',
      series: json['category'] != null
          ? json['category']['name'] ?? 'Sermon'
          : 'Sermon',
      title: json['title'] ?? '',
      preacher: json['speaker'] ?? '',
      duration: formattedDuration,
      thumbnailUrl: json['thumbnail_url'],
      date: DateTime.tryParse('${json['date'] ?? ''}')?.toLocal(),
    );
  }
}
