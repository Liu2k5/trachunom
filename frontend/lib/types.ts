/** Kiểu dữ liệu trả về từ API tra cứu của backend (chỉ đọc). */

export type EntitySummary = {
    id?: number;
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

export type CharacterDto = {
    characterString?: string;
    ids?: string;
    additionalStrokeNumber?: number;
    totalStrokeNumber?: number;
    radical?: { characterString?: string };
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

export type ExampleDto = {
    id?: number;
    hnomString?: string;
    qnguString?: string;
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
};

export type StructureSummary = {
    id?: number;
    character?: string;
    ids?: string;
    operator?: string;
    parts?: string[];
};
