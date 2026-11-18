class ChurchModel {
  final String id;
  final String name;
  final String slug;
  final String? logoUrl;
  final String? coverImageUrl;
  final String? address;
  final String? city;
  final String? country;
  final String? contactEmail;
  final String? contactPhone;
  final String? website;
  final String? missionStatement;
  final String? visionStatement;
  final String? sundayServiceTime;
  final bool isActive;
  final bool isDefault;

  ChurchModel({
    required this.id,
    required this.name,
    required this.slug,
    this.logoUrl,
    this.coverImageUrl,
    this.address,
    this.city,
    this.country,
    this.contactEmail,
    this.contactPhone,
    this.website,
    this.missionStatement,
    this.visionStatement,
    this.sundayServiceTime,
    this.isActive = true,
    this.isDefault = false,
  });

  factory ChurchModel.fromJson(Map<String, dynamic> json) {
    return ChurchModel(
      id: json['_id']?.toString() ?? json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      slug: json['slug']?.toString() ?? '',
      logoUrl: json['logo_url']?.toString(),
      coverImageUrl: json['cover_image_url']?.toString(),
      address: json['address']?.toString(),
      city: json['city']?.toString(),
      country: json['country']?.toString(),
      contactEmail: json['contact_email']?.toString(),
      contactPhone: json['contact_phone']?.toString(),
      website: json['website']?.toString(),
      missionStatement: json['mission_statement']?.toString(),
      visionStatement: json['vision_statement']?.toString(),
      sundayServiceTime: json['sunday_service_time']?.toString(),
      isActive: json['isActive'] == true || json['isActive'] == 'true',
      isDefault: json['isDefault'] == true,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      '_id': id,
      'name': name,
      'slug': slug,
      'logo_url': logoUrl,
      'cover_image_url': coverImageUrl,
      'address': address,
      'city': city,
      'country': country,
      'contact_email': contactEmail,
      'contact_phone': contactPhone,
      'website': website,
      'mission_statement': missionStatement,
      'vision_statement': visionStatement,
      'sunday_service_time': sundayServiceTime,
      'isActive': isActive,
      'isDefault': isDefault,
    };
  }

  // Fallback default church (PIWC Stoneyburn)
  static ChurchModel get defaultChurch => ChurchModel(
        id: '6afa8ae44c5e4702f2b95259',
        name: 'PIWC Stoneyburn',
        slug: 'piwc-stoneyburn',
        city: 'Stoneyburn',
        country: 'United Kingdom',
        address: '71 Stoneyburn Street, EH47 8JT',
        contactEmail: 'piwcstoneyburn@gmail.com',
        sundayServiceTime: '10:00 AM – 12:30 PM',
        isDefault: true,
      );
}
