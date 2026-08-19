interface EntityDto {
    id?: number;
    structureId?: number;
    pronunciationId?: number;
    meaningId?: number;
    languageId?: number;
    description?: string;
    compound: boolean;
    attested: boolean;
    standardised: boolean;
    hnomString?: string;
    qnguString?: string;
    explanationsString?: string;
    structureString?: string;
    pronunciationString?: string;
    languageString?: string;
}
export default EntityDto;
