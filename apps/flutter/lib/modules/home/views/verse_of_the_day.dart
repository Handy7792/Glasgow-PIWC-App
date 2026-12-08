/// Today's verse as shown on the home screen: from the backend (YouVersion's
/// verse of the day, or the verse of the church's devotional when the church
/// turned the automatic verse off), or a built-in verse when offline.
class DailyVerse {
  final String text;
  final String reference;

  /// Where the verse is in the Bible; null when a devotional's reference
  /// could not be matched to a book (then the devotional is opened instead).
  final String? bookId;
  final String? book;
  final int? chapter;
  final int? verseStart;
  final int? verseEnd;
  final int? chaptersCount;

  /// Bible version of [text]; null for the built-in (KJV) fallback and for a
  /// devotional's own quote.
  final int? versionId;
  final String? versionLabel;

  /// Set when the verse comes from the church's devotional of the day.
  final String? devotionalId;

  const DailyVerse({
    required this.text,
    required this.reference,
    this.bookId,
    this.book,
    this.chapter,
    this.verseStart,
    this.verseEnd,
    this.chaptersCount,
    this.versionId,
    this.versionLabel,
    this.devotionalId,
  });

  bool get fromDevotional => devotionalId != null;
  bool get hasChapter => bookId != null && chapter != null && verseStart != null;

  static DailyVerse? fromJson(Map<String, dynamic> j) {
    final text = (j['text'] ?? '').toString().trim();
    final bookId = j['book_id']?.toString();
    final chapter = int.tryParse('${j['chapter']}');
    final start = int.tryParse('${j['verse_start']}');
    final devotionalId = j['source'] == 'devotional' ? j['devotional_id']?.toString() : null;
    final located = bookId != null && bookId.isNotEmpty && chapter != null && start != null;
    if (text.isEmpty || (!located && devotionalId == null)) return null;
    final version = j['version'] is Map ? j['version'] as Map : const {};
    return DailyVerse(
      text: text,
      reference: (j['reference'] ?? '').toString(),
      bookId: located ? bookId : null,
      book: located ? (j['book'] ?? bookId).toString() : null,
      chapter: located ? chapter : null,
      verseStart: located ? start : null,
      verseEnd: located ? (int.tryParse('${j['verse_end']}') ?? start) : null,
      chaptersCount: int.tryParse('${j['chapters_count']}'),
      versionId: int.tryParse('${version['id']}'),
      versionLabel: devotionalId == null ? version['abbreviation']?.toString() : null,
      devotionalId: devotionalId,
    );
  }

  factory DailyVerse.builtIn([DateTime? date]) {
    final v = VerseOfTheDay.today(date);
    final range = v.verses.split('-').map(int.parse).toList();
    return DailyVerse(
      text: v.text,
      reference: v.reference,
      bookId: v.bookId,
      book: v.book,
      chapter: v.chapter,
      verseStart: range.first,
      verseEnd: range.last,
      chaptersCount: v.maxChapters,
    );
  }

  String get shareText =>
      '"$text"\n- $reference${versionLabel != null ? ' ($versionLabel)' : ''}';
}

/// Built-in fallback: a verse for each day (KJV, public domain).
///
/// [bookId] is the Bible book code the app's Bible screens use (USFM), so
/// "Read chapter" opens the chapter directly.
class VerseOfTheDay {
  final String text;
  final String book;
  final String bookId;
  final int chapter;
  final String verses;
  final int maxChapters;

  const VerseOfTheDay(this.text, this.book, this.bookId, this.chapter, this.verses, this.maxChapters);

  String get reference => '$book $chapter:$verses';

  static VerseOfTheDay today([DateTime? date]) {
    final d = date ?? DateTime.now();
    final dayOfYear = DateTime(d.year, d.month, d.day).difference(DateTime(d.year)).inDays;
    return all[dayOfYear % all.length];
  }

  static const all = <VerseOfTheDay>[
    VerseOfTheDay('The Lord is my shepherd; I shall not want.', 'Psalm', 'PSA', 23, '1', 150),
    VerseOfTheDay('For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.', 'John', 'JHN', 3, '16', 21),
    VerseOfTheDay('I can do all things through Christ which strengtheneth me.', 'Philippians', 'PHP', 4, '13', 4),
    VerseOfTheDay('Trust in the Lord with all thine heart; and lean not unto thine own understanding.', 'Proverbs', 'PRO', 3, '5', 31),
    VerseOfTheDay('Be still, and know that I am God.', 'Psalm', 'PSA', 46, '10', 150),
    VerseOfTheDay('And we know that all things work together for good to them that love God.', 'Romans', 'ROM', 8, '28', 16),
    VerseOfTheDay('Fear thou not; for I am with thee: be not dismayed; for I am thy God.', 'Isaiah', 'ISA', 41, '10', 66),
    VerseOfTheDay('This is the day which the Lord hath made; we will rejoice and be glad in it.', 'Psalm', 'PSA', 118, '24', 150),
    VerseOfTheDay('Come unto me, all ye that labour and are heavy laden, and I will give you rest.', 'Matthew', 'MAT', 11, '28', 28),
    VerseOfTheDay('Thy word is a lamp unto my feet, and a light unto my path.', 'Psalm', 'PSA', 119, '105', 150),
    VerseOfTheDay('Be strong and of a good courage; be not afraid, for the Lord thy God is with thee whithersoever thou goest.', 'Joshua', 'JOS', 1, '9', 24),
    VerseOfTheDay('But they that wait upon the Lord shall renew their strength; they shall mount up with wings as eagles.', 'Isaiah', 'ISA', 40, '31', 66),
    VerseOfTheDay('The Lord is my light and my salvation; whom shall I fear?', 'Psalm', 'PSA', 27, '1', 150),
    VerseOfTheDay('Casting all your care upon him; for he careth for you.', '1 Peter', '1PE', 5, '7', 5),
    VerseOfTheDay('Rejoice in the Lord alway: and again I say, Rejoice.', 'Philippians', 'PHP', 4, '4', 4),
    VerseOfTheDay('Jesus Christ the same yesterday, and to day, and for ever.', 'Hebrews', 'HEB', 13, '8', 13),
    VerseOfTheDay('God is our refuge and strength, a very present help in trouble.', 'Psalm', 'PSA', 46, '1', 150),
    VerseOfTheDay('Delight thyself also in the Lord; and he shall give thee the desires of thine heart.', 'Psalm', 'PSA', 37, '4', 150),
    VerseOfTheDay('But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.', 'Matthew', 'MAT', 6, '33', 28),
    VerseOfTheDay('Ye are the light of the world. A city that is set on an hill cannot be hid.', 'Matthew', 'MAT', 5, '14', 28),
    VerseOfTheDay('Let all your things be done with charity.', '1 Corinthians', '1CO', 16, '14', 16),
    VerseOfTheDay('The joy of the Lord is your strength.', 'Nehemiah', 'NEH', 8, '10', 13),
    VerseOfTheDay('I am the way, the truth, and the life: no man cometh unto the Father, but by me.', 'John', 'JHN', 14, '6', 21),
    VerseOfTheDay('Create in me a clean heart, O God; and renew a right spirit within me.', 'Psalm', 'PSA', 51, '10', 150),
    VerseOfTheDay('Now faith is the substance of things hoped for, the evidence of things not seen.', 'Hebrews', 'HEB', 11, '1', 13),
    VerseOfTheDay('Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.', 'Philippians', 'PHP', 4, '6', 4),
    VerseOfTheDay('For I know the thoughts that I think toward you, saith the Lord, thoughts of peace, and not of evil, to give you an expected end.', 'Jeremiah', 'JER', 29, '11', 52),
    VerseOfTheDay('O give thanks unto the Lord; for he is good: for his mercy endureth for ever.', 'Psalm', 'PSA', 136, '1', 150),
    VerseOfTheDay('Peace I leave with you, my peace I give unto you: let not your heart be troubled, neither let it be afraid.', 'John', 'JHN', 14, '27', 21),
    VerseOfTheDay('The name of the Lord is a strong tower: the righteous runneth into it, and is safe.', 'Proverbs', 'PRO', 18, '10', 31),
    VerseOfTheDay('Pray without ceasing. In every thing give thanks.', '1 Thessalonians', '1TH', 5, '17-18', 5),
  ];
}
