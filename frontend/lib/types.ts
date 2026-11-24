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
    explanationsString?: string;
};

export type EntityEvolutionDto = {
    fromEntityId?: number;
    toEntityId?: number;
    descriptionId?: number;
    description?: string;
    fromEntity?: EntitySummary;
};

/** Khoảng thời gian xuất hiện theo một nguồn tư liệu. */
export type SourceYear = {
    id?: number;
    nameQngu?: string;
    nameHnom?: string;
    startYear?: number;
    endYear?: number;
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
    page?: number;
};

export type EntityDetail = {
    id?: number;
    hnomString?: string;
    qnguString?: string;
    explanationsString?: string;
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
