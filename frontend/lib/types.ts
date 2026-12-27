/** Kiểu dữ liệu trả về từ API tra cứu của backend (chỉ đọc). */

export type CompositionMatch = {
    structureId?: number;
    character?: string;
    unicode?: number;
    entityId?: number;
    ids?: string;
    exact?: boolean;
};

/** Thông tin tối thiểu của một chữ, dùng để vẽ lại hình chữ từ cấu tạo. */
export type CharacterInfo = {
    unicode?: number;
    character?: string;
    ids?: string;
};

export type EntitySummary = {
    id?: number;
    structureId?: number;
    hnomString?: string;
    qnguString?: string;
    explanationsString?: string;
    structureString?: string;
    pronunciationString?: string;
    languageString?: string;
    description?: string;
    compound?: boolean;
    attested?: boolean;
};

export type RadicalDto = {
    id?: string;
    radicalUnicode?: number;
    unicode?: number;
    strokeNumber?: number;
    string?: string;
};

export type CharacterDto = {
    characterString?: string;
    ids?: string;
    additionalStrokeNumber?: number;
    totalStrokeNumber?: number;
    radical?: RadicalDto;
    radicalString?: string;
    radicalStringByUnicode?: string;
};

export type StructureDto = {
    id?: number;
    character?: CharacterDto;
    characterString?: string;
    structureTypeId?: number;
};

export type PronunciationDto = {
    id?: number;
    pronunciationString?: string;
    characterWithPronunciationsString?: string;
};

export type MeaningDto = {
    id?: number;
    originId?: number | null;
    origin?: MeaningDto | null;
    explanations?: { id?: number; description?: string }[];
    explanationsString?: string;
    charactersString?: string | null;
};

export type EntityEvolutionDto = {
    fromEntityId?: number;
    toEntityId?: number;
    descriptionId?: number;
    description?: string;
    fromEntity?: EntitySummary;
};

/** Một nhánh trong cây diễn biến thực thể (đệ quy theo các thực thể nguồn). */
export type EntityEvolutionBranch = {
    fromEntityId?: number;
    description?: string;
    fromEntity?: EntitySummary;
    parents: EntityEvolutionBranch[];
};

/** Một nút trong cây diễn biến âm đọc. */
export type PronunciationEvolutionNode = {
    id?: number;
    pronunciationString?: string;
    ancestors?: PronunciationEvolutionNode[];
    descendants?: PronunciationEvolutionNode[];
};

/** Khoảng thời gian xuất hiện theo một nguồn tư liệu. */
export type SourceYear = {
    id?: number;
    nameQngu?: string;
    nameHnom?: string;
    startYear?: number;
    endYear?: number;
};

/** Một vùng đánh dấu trên ảnh dẫn chứng của thực thể. */
export type ImageEvidence = {
    /** Khóa vùng đánh dấu (một chữ có thể có nhiều vùng trên cùng một ảnh). */
    markId?: number;
    imageId?: number;
    entityId?: number;
    link?: string;
    /** Ảnh nhỏ đã cắt theo vùng đánh dấu (nếu backend đã cắt). */
    cropLink?: string;
    sourceNameQngu?: string;
    sourceNameHnom?: string;
    page?: number;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
};

/** Một vùng đánh dấu trên ảnh gốc, dùng cho trang xem ảnh `/media`. */
export type MediaMark = {
    id?: number;
    entityId?: number;
    entityString?: string;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    cropLink?: string;
};

/** Ảnh gốc của một trang tư liệu kèm các vùng đánh dấu. */
export type MediaImage = {
    id?: number;
    link?: string;
    sourceId?: number;
    sourceNameQngu?: string;
    sourceNameHnom?: string;
    authorQngu?: string;
    writerQngu?: string;
    fullNameQngu?: string;
    page?: number;
    marks?: MediaMark[];
};

/** Cấu hình API do backend công bố (chức năng cập nhật có mở hay không). */
export type ApiConfig = {
    updateEnabled?: boolean;
};

/** Dữ liệu gửi lên khi cập nhật một thực thể. */
export type EntityUpdatePayload = {
    description?: string;
    compound?: boolean;
    attested?: boolean;
    standardised?: boolean;
};

/** Dữ liệu gửi lên khi cập nhật một chữ. */
export type CharacterUpdatePayload = {
    ids?: string;
    additionalStrokeNumber?: number;
    totalStrokeNumber?: number;
};

export type ExampleWordDto = {
    exampleId?: number;
    entityId?: number;
    position?: number;
    entity?: EntitySummary;
};

export type ExampleDto = {
    id?: number;
    hnomString?: string;
    qnguString?: string;
    exampleWords?: ExampleWordDto[];
    sourceNameQngu?: string;
    sourceNameHnom?: string;
    sourceDescription?: string;
    page?: number;
};

export type EntityDetail = {
    id?: number;
    hnomString?: string;
    qnguString?: string;
    /** Các giải nghĩa của thực thể, mỗi giải nghĩa một dòng. */
    explanations?: string[];
    description?: string;
    compound?: boolean;
    attested?: boolean;
    standardised?: boolean;
    structure?: StructureDto;
    structureIds?: string;
    pronunciation?: PronunciationDto;
    meaning?: MeaningDto;
    synonyms?: EntitySummary[];
    variants?: EntitySummary[];
    compositionComponents?: EntitySummary[];
    beingSemanticComponents?: EntitySummary[];
    beingPhoneticComponents?: EntitySummary[];
    havingSameSemanticComponents?: Record<string, EntitySummary[]>;
    havingSamePhoneticComponents?: Record<string, EntitySummary[]>;
    evolutions?: EntityEvolutionDto[];
    examples?: ExampleDto[];
    sources?: SourceYear[];
    evidences?: ImageEvidence[];
};

export type StructureSummary = {
    id?: number;
    character?: string;
    ids?: string;
    operator?: string;
    parts?: string[];
};

/** Mắt trong cây cấu tạo (dùng để vẽ sơ đồ cấu tạo). */
export type StructureNode = {
    id?: number;
    character?: string;
    operator?: string;
    classification?: 'semantic' | 'phonetic' | 'other' | null;
    gridTemplateColumns?: string;
    children?: StructureNode[];
};
