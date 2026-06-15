package com.liu.trachunom.mapper;

import com.liu.trachunom.dto.*;
import com.liu.trachunom.entity.character.CharacterX;
import com.liu.trachunom.entity.character.Radical;
import com.liu.trachunom.entity.character.TradSimpStandard;
import com.liu.trachunom.entity.character.TradSimpStandardId;
import com.liu.trachunom.entity.entity.*;
import com.liu.trachunom.entity.evidence.*;
import com.liu.trachunom.entity.example.Example;
import com.liu.trachunom.entity.example.ExampleWord;
import com.liu.trachunom.entity.example.ExampleWordId;
import com.liu.trachunom.entity.meaning.Explanation;
import com.liu.trachunom.entity.meaning.Meaning;
import com.liu.trachunom.entity.meaning.MeaningExplanation;
import com.liu.trachunom.entity.meaning.MeaningExplanationId;
import com.liu.trachunom.entity.pronunciation.Pronunciation;
import com.liu.trachunom.entity.pronunciation.PronunciationEvolution;
import com.liu.trachunom.entity.pronunciation.PronunciationEvolutionId;
import com.liu.trachunom.entity.pronunciation.QuocNgu;
import com.liu.trachunom.entity.structure.*;
import com.liu.trachunom.service.character.CharacterService;
import com.liu.trachunom.service.character.RadicalService;
import com.liu.trachunom.service.entity.EntityService;
import com.liu.trachunom.service.entity.EvolutionDescriptionService;
import com.liu.trachunom.service.entity.LanguageService;
import com.liu.trachunom.service.evidence.ImageService;
import com.liu.trachunom.service.evidence.SourceService;
import com.liu.trachunom.service.evidence.StyleService;
import com.liu.trachunom.service.example.ExampleService;
import com.liu.trachunom.service.example.ExampleWordService;
import com.liu.trachunom.service.meaning.ExplanationService;
import com.liu.trachunom.service.meaning.MeaningService;
import com.liu.trachunom.service.pronunciation.PronunciationEvolutionService;
import com.liu.trachunom.service.pronunciation.PronunciationService;
import com.liu.trachunom.service.pronunciation.QuocNguService;
import com.liu.trachunom.service.structure.StructureClassificationService;
import com.liu.trachunom.service.structure.StructureService;
import com.liu.trachunom.service.structure.StructureTypeService;
import com.vaadin.flow.server.auth.AnonymousAllowed;
import com.vaadin.hilla.BrowserCallable;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Component
@BrowserCallable
@AnonymousAllowed
@RequiredArgsConstructor
@Slf4j
public class EntityMapper {
    private final EntityService entityService;
    private final ExampleService exampleService;
    private final ExampleWordService exampleWordService;
    private final RadicalService radicalService;
    private final CharacterService characterService;
    private final StructureService structureService;
    private final StructureClassificationService structureClassificationService;
    private final QuocNguService quocNguService;
    private final PronunciationService pronunciationService;
    private final MeaningService meaningService;
    private final ExplanationService explanationService;
    private final LanguageService languageService;
    private final SourceService sourceService;
    private final StyleService styleService;
    private final PronunciationEvolutionService pronunciationEvolutionService;
    private final EvolutionDescriptionService evolutionDescriptionService;
    private final StructureTypeService structureTypeService;
    private final ImageService imageService;

    public LanguageDto toLanguageDto(Language entity) {
        if (entity == null) {
            return null;
        }
        return LanguageDto.builder()
                .id(entity.getId())
                .abbreviation(entity.getAbbreviation())
                .build();
    }

    public ExplanationDto toExplanationDto(Explanation entity) {
        if (entity == null) {
            return null;
        }
        return ExplanationDto.builder()
                .id(entity.getId())
                .description(entity.getDescription())
                .build();
    }

    public MeaningDto toMeaningDto(Meaning meaning) {
        if (meaning == null) {
            return null;
        }

        List<ExplanationDto> explanationDtos = null;
        if (meaning.getExplanations() != null) {
            explanationDtos = meaning.getExplanations().stream()
                    .map(this::toExplanationDto)
                    .collect(Collectors.toList());
        }

        MeaningDto originDto = toMeaningDto(meaning.getOrigin());

        return MeaningDto.builder()
                .id(meaning.getId())
                .originId(meaning.getOrigin() != null ? meaning.getOrigin().getId() : null)
                .origin(originDto)
                .explanations(explanationDtos)
                .explanationsString(meaning.getExplanationsString())
                .build();
    }

    public CharacterDto toCharacterDto(CharacterX entity) {
        if (entity == null) {
            return null;
        }
        return CharacterDto.builder()
                .characterString(Character.toString(entity.getUnicode()))
                .radical(entity.getRadical() != null ? toRadicalDto(entity.getRadical()) : null)
                .additionalStrokeNumber(entity.getAdditionalStrokeNumber())
                .totalStrokeNumber(entity.getTotalStrokeNumber())
                .build();
    }

    public PronunciationDto toPronunciationDto(Pronunciation entity) {
        if (entity == null) {
            return null;
        }

        String pronunciationString = entity.getString();
        if (pronunciationString.trim().isEmpty()) {
            List<PronunciationEvolution> evolutions = pronunciationEvolutionService.findByFromPronunciation(entity);
            StringBuilder stringBuilder = new StringBuilder();

            if (evolutions.isEmpty()) {
                stringBuilder.append(" ");
            } else {
                stringBuilder.append("*");
                final boolean[] first = {true};
                evolutions.forEach(e -> {
                    String toPronunciationString = e.getToPronunciation().getString();
                    stringBuilder.append(first[0] ? " " : "-").append(toPronunciationString);
                    first[0] = false;
                });
            }
            pronunciationString = stringBuilder.toString();
        }

        StringBuilder stringBuilder1 = new StringBuilder();
        entityService.findByPronunciation(entity).forEach(e -> stringBuilder1.append(e != null
                ? entityService.getHnomStringById(e.getId())
                : "")
                .append(" "));


        return PronunciationDto.builder()
                .id(entity.getId())
                .quocNguId(entity.getQuocNgu() != null ? entity.getQuocNgu().getId() : null)
                .pronunciationString(pronunciationString)
                .characterWithPronunciationsString(pronunciationString + " " + stringBuilder1.toString().trim())
                .build();
    }

    public StructureClassificationDto toStructureClassificationDto(StructureClassification entity) {
        if (entity == null) {
            return null;
        }
        return StructureClassificationDto.builder()
                .id(entity.getId())
                .description(entity.getDescription())
                .build();
    }

    public StructureComponentDto toStructureComponentDto(StructureComponent structureComponent) {
        if (structureComponent == null) {
            return null;
        }
        return StructureComponentDto.builder()

                .structureId(structureComponent.getStructure() != null ? structureComponent.getStructure().getId() : null)
                .structureCharacterString(structureComponent.getStructure() != null ?
                        structureComponent.getStructure().getCharacterString() : null)
                .structureComponentId(structureComponent.getStructureComponent() != null ? structureComponent.getStructureComponent().getId() : null)
                .structureComponentCharacterString(structureComponent.getStructureComponent() != null ?
                        structureService.getCharacterStringById(structureComponent.getStructureComponent().getId()) : null)
                .classificationId(structureComponent.getStructureClassification() != null ? structureComponent.getStructureClassification().getId() : null)
                .classificationDescription(structureComponent.getStructureClassification() != null ?
                        structureComponent.getStructureClassification().getDescription() : null)
                .quantity(structureComponent.getQuantity())
                .position(structureComponent.getId() != null ? structureComponent.getId().getPosition() : 0)
                .build();
    }

    public StructureComponentDto getNewStructureComponentDtoWithStructureId(Long structureId) {
        return StructureComponentDto.builder()
                .structureId(structureId)
                .build();
    }

    public StructureComponentDto getNewStructureComponentDto() {
        return new StructureComponentDto();
    }

    public StructureDescriptionDto toStructureDescriptionDto(StructureDescription structureDescription) {
        if (structureDescription == null) {
            return null;
        }
        return StructureDescriptionDto.builder()
                .id(structureDescription.getStructure() != null ? structureDescription.getStructure().getId() : null)
                .descriptionStructureId(structureDescription.getDescriptionStructure() != null ? structureDescription.getDescriptionStructure().getId() : null)
                .descriptionStructureCharacterString(structureDescription.getDescriptionStructure() != null ?
                        structureService.getCharacterStringById(structureDescription.getDescriptionStructure().getId()) : null)
                .build();
    }

    public StructureDescriptionDto getNewStructureDescriptionDtoWithStructureId(Long structureId) {
        return StructureDescriptionDto.builder()
                .id(structureId)
                .build();
    }

    public StructureDescriptionDto getNewStructureDescriptionDto() {
        return new StructureDescriptionDto();
    }

    public StructureDto toStructureDto(Structure structure) {
        if (structure == null) {
            return null;
        }

        String characterString;
        if (structure.getCharacter() != null) {
            characterString = structure.getCharacterString();
        } else {
            characterString = structureService.getCharacterStringById(structure.getId());
        }

        StringBuilder stringBuilder = new StringBuilder();
        entityService.findByStructure(structure).forEach(e -> stringBuilder.append(e != null
                ? entityService.getQnguStringById(e.getId())
                : "")
                .append(" "));

        return StructureDto.builder()
                .id(structure.getId())
                .character(toCharacterDto(structure.getCharacter()))
                .width(structure.getWidth())
                .height(structure.getHeight())
                .innerWidth(structure.getInnerWidth())
                .innerHeight(structure.getInnerHeight())
                .structureTypeId(structure.getStructureType() == null ? null : structure.getStructureType().getId())
                .characterString(characterString)
                .characterWithPronunciationsString(structure.getId() + " " + characterString + " " + stringBuilder.toString().trim())
                .build();
    }

    public EntityDto toEntityDto(EntityX entity) {
        if (entity == null) {
            return new EntityDto();
        }

        Structure structure = entity.getStructure();
        Pronunciation pronunciation = entity.getPronunciation();
        Meaning meaning = entity.getMeaning();
        Language language = entity.getLanguage();

        String explanationsString = "";
        try {
            List<Explanation> explanations = meaning.getExplanations();
            if (explanations != null && !explanations.isEmpty()) {
                explanationsString = explanations.getFirst().getDescription();
                if (explanations.size() > 1) {
                    explanationsString += " ...";
                }
            }
        } catch (NullPointerException ignored) {
        }


        return EntityDto.builder()
                .id(entity.getId())
                .structureId(structure == null ? null : structure.getId())
                .pronunciationId(pronunciation == null ? null : pronunciation.getId())
                .meaningId(meaning == null ? null : meaning.getId())
                .languageId(language == null ? null : language.getId())
                .description(entity.getDescription())
                .compound(entity.isCompound())
                .attested(entity.isAttested())
                .standardised(entity.isStandardised())
                .hnomString(entity.getId() == null ? "lazy load?" : entityService.getHnomStringById(entity.getId()))
                .qnguString(entity.getId() == null ? "lazy load?" : entityService.getQnguStringById(entity.getId()))
                .explanationsString(explanationsString)
                .structureString(structure != null ? structureService.getCharacterStringById(structure.getId()) : null)
                .pronunciationString(pronunciation != null ? entityService.getQnguStringById(pronunciation.getId()) : null)
                .languageString(language != null ? language.getAbbreviation() : null)
                .build();
    }

    public EntityDto toDto(EntityX entity) {
        return toEntityDto(entity);
    }

    public List<EntityDto> toEntityDtoList(List<EntityX> entities) {
        if (entities == null) {
            return new ArrayList<>();
        }
        return entities.stream()
                .map(this::toEntityDto)
                .collect(Collectors.toList());
    }

    public EntityCompositionDto toEntityCompositionDto(EntityComposition composition) {
        if (composition == null) {
            return null;
        }
        return EntityCompositionDto.builder()
                .parentEntityId(composition.getParentEntity().getId())
                .childEntityId(composition.getChildEntity().getId())
                .childEntity(toEntityDto(composition.getChildEntity()))
                .position(composition.getId().getPosition().intValue())
                .build();
    }

    public EntityEvolutionDto toEntityEvolutionDto(EntityEvolution evolution) {
        if (evolution == null) {
            return null;
        }

        EvolutionDescription evolutionDescription = evolution.getEvolutionDescription();
        return EntityEvolutionDto.builder()
                .fromEntityId(evolution.getFromEntity().getId())
                .toEntityId(evolution.getToEntity().getId())
                .description(evolutionDescription != null ? evolutionDescription.getDescription() : null)
                .descriptionId(evolutionDescription != null ? evolutionDescription.getId() : null)
                .fromEntity(toEntityDto(evolution.getFromEntity()))
                .build();
    }

    public ExampleDto toExampleDto(Example example) {
        if (example == null) {
            return null;
        }
        return ExampleDto.builder()
                .id(example.getId())
                .hnomString(exampleService.getHnomStringByExampleId(example.getId()))
                .qnguString(exampleService.getQnguStringByExampleId(example.getId()))
                .exampleWords(exampleWordService
                        .findByExampleId(example.getId())
                        .stream()
                        .sorted(Comparator.comparing(o -> o.getExampleWordId().getPosition()))
                        .map(this::toExampleWordDto)
                        .collect(Collectors.toList()))
                .sourceId(example.getSource() != null ? example.getSource().getId() : null)
                .sourceNameQngu(example.getSource() != null ? example.getSource().getNameQngu() : null)
                .sourceNameHnom(example.getSource() != null ? example.getSource().getNameHnom() : null)
                .sourceDescription(example.getSource() != null ? example.getSource().getDescription() : null)
                .sourceAuthorQngu(example.getSource() != null ? example.getSource().getAuthorQngu() : null)
                .sourceAuthorHnom(example.getSource() != null ? example.getSource().getAuthorHnom() : null)
                .sourceWriterQngu(example.getSource() != null ? example.getSource().getWriterQngu() : null)
                .sourceWriterHnom(example.getSource() != null ? example.getSource().getWriterHnom() : null)
                .sourceStyleDescription(example.getSource() != null && example.getSource().getStyle() != null ? example.getSource().getStyle().getDescription() : null)
                .page(example.getPage())
                .build();
    }

    public ExampleWordDto toExampleWordDto(ExampleWord exampleWord) {
        if (exampleWord == null) {
            return null;
        }
        return ExampleWordDto.builder()
                .exampleId(exampleWord.getExample().getId())
                .entityId(exampleWord.getEntity().getId())
                .position(exampleWord.getExampleWordId().getPosition().intValue())
                .entity(toEntityDto(exampleWord.getEntity()))
                .build();
    }

    public List<RadicalDto> toRadicalDtoList(List<Radical> radicals) {
        if (radicals == null) {
            return new ArrayList<>();
        }
        return radicals.stream()
                .map(this::toRadicalDto)
                .collect(Collectors.toList());
    }

    public RadicalDto toRadicalDto(Radical radical) {
        if (radical == null) {
            return null;
        }
        return RadicalDto.builder()
                .id(radical.getId())
                .radicalUnicode(radical.getRadicalUnicode())
                .unicode(radical.getUnicode())
                .strokeNumber(radical.getStrokeNumber())
                .build();
    }

    public Radical toRadical(RadicalDto radicalDto) {
        if (radicalDto == null) {
            return null;
        }
        return Radical.builder()
                .id(radicalDto.getId())
                .radicalUnicode(radicalDto.getRadicalUnicode())
                .unicode(radicalDto.getUnicode())
                .strokeNumber(radicalDto.getStrokeNumber())
                .build();
    }

    public SourceDto toSourceDto(Source source) {
        if (source == null) {
            return null;
        }
        return SourceDto.builder()
                .id(source.getId())
                .nameQngu(source.getNameQngu())
                .nameHnom(source.getNameHnom())
                .fullNameQngu(source.getFullNameQngu())
                .fullNameHnom(source.getFullNameHnom())
                .description(source.getDescription())
                .authorQngu(source.getAuthorQngu())
                .authorHnom(source.getAuthorHnom())
                .writerQngu(source.getWriterQngu())
                .writerHnom(source.getWriterHnom())
                .styleId(source.getStyle() != null ? source.getStyle().getId() : null)
                .styleDescription(source.getStyle() != null ? source.getStyle().getDescription() : null)
                .startYear(source.getStartYear())
                .endYear(source.getEndYear())
                .build();
    }

    public Source toSource(SourceDto sourceDto) {
        if (sourceDto == null) {
            return null;
        }
        return Source.builder()
                .id(sourceDto.getId())
                .nameQngu(sourceDto.getNameQngu())
                .nameHnom(sourceDto.getNameHnom())
                .fullNameQngu(sourceDto.getFullNameQngu())
                .fullNameHnom(sourceDto.getFullNameHnom())
                .description(sourceDto.getDescription())
                .authorQngu(sourceDto.getAuthorQngu())
                .authorHnom(sourceDto.getAuthorHnom())
                .writerQngu(sourceDto.getWriterQngu())
                .writerHnom(sourceDto.getWriterHnom())
                .style(sourceDto.getStyleId() != null ? styleService.findById(sourceDto.getStyleId()) : null)
                .startYear(sourceDto.getStartYear())
                .endYear(sourceDto.getEndYear())
                .build();
    }

    public Language toLanguage(LanguageDto languageDto) {
        if (languageDto == null) {
            return null;
        }
        return Language.builder()
                .id(languageDto.getId())
                .abbreviation(languageDto.getAbbreviation())
                .build();
    }

    public StyleDto toStyleDto(Style style) {
        if (style == null) {
            return null;
        }
        return StyleDto.builder()
                .id(style.getId())
                .description(style.getDescription())
                .build();
    }

    public Style toStyle(StyleDto styleDto) {
        if (styleDto == null) {
            return null;
        }
        return Style.builder()
                .id(styleDto.getId())
                .description(styleDto.getDescription())
                .build();
    }

    public CharacterX toCharacter(CharacterDto characterDto) {
        if (characterDto == null) {
            return null;
        }
        return CharacterX.builder()
                .unicode(!characterDto.getCharacterString().isEmpty() ? characterDto.getCharacterString().codePointAt(0) : null)
                .radical(radicalService.findById(characterDto.getRadical().getId()))
                .additionalStrokeNumber(characterDto.getAdditionalStrokeNumber())
                .totalStrokeNumber(characterDto.getTotalStrokeNumber())
                .build();
    }

    public TradSimpStandard toTradSimpStandard(TradSimpStandardDto tradSimpStandardDto) {
        if (tradSimpStandardDto == null) {
            return null;
        }
        CharacterX traditionalCharacter = characterService.findByUnicode(!tradSimpStandardDto.getTraditionalString().isEmpty() ? tradSimpStandardDto.getTraditionalString().codePointAt(0) : null);
        CharacterX simplifiedCharacter = characterService.findByUnicode(!tradSimpStandardDto.getSimplifiedString().isEmpty() ? tradSimpStandardDto.getSimplifiedString().codePointAt(0) : null);

        return TradSimpStandard.builder()
                .id(TradSimpStandardId.builder()
                        .traditionalUnicode(!tradSimpStandardDto.getTraditionalString().isEmpty() ? tradSimpStandardDto.getTraditionalString().codePointAt(0) : null)
                        .simplifiedUnicode(!tradSimpStandardDto.getSimplifiedString().isEmpty() ? tradSimpStandardDto.getSimplifiedString().codePointAt(0) : null)
                        .build())
                .traditionalCharacter(traditionalCharacter)
                .simplifiedCharacter(simplifiedCharacter)
                .build();
    }

    public TradSimpStandardDto toTradSimpStandardDto(TradSimpStandard tradSimpStandard) {
        if (tradSimpStandard == null) {
            return null;
        }
        return TradSimpStandardDto.builder()
                .traditionalString(Character.toString(tradSimpStandard.getId().getTraditionalUnicode()))
                .simplifiedString(Character.toString(tradSimpStandard.getId().getSimplifiedUnicode()))
                .build();
    }

    public Structure toStructure(StructureDto structureDto) {
        if (structureDto == null) {
            return null;
        }

        CharacterX character = null;
        // Ưu tiên lấy từ unicode
        if (structureDto.getCharacterString() != null) {
            character = characterService.findByUnicode(!structureDto.getCharacterString().isEmpty() ? structureDto.getCharacterString().codePointAt(0) : null);
        } else if (structureDto.getCharacter() != null) {
            character = toCharacter(structureDto.getCharacter());
        }

        StructureType structureType = structureDto.getStructureTypeId() == null
                ? null
                : structureTypeService.findById(structureDto.getStructureTypeId());

        return Structure.builder()
                .id(structureDto.getId())
                .character(character)
                .structureType(structureType)
                .width(structureDto.getWidth())
                .height(structureDto.getHeight())
                .innerWidth(structureDto.getInnerWidth())
                .innerHeight(structureDto.getInnerHeight())
                .build();
    }

    public StructureComponent toStructureComponent(StructureComponentDto structureComponentDto) {
        if (structureComponentDto == null) {
            return null;
        }

        StructureComponentId id = StructureComponentId.builder()
                .structureId(structureComponentDto.getStructureId())
                .structureComponentId(structureComponentDto.getStructureComponentId())
                .classificationId(structureComponentDto.getClassificationId())
                .position(structureComponentDto.getPosition())
                .build();

        return StructureComponent.builder()
                .id(id)
                .structure(structureComponentDto.getStructureId() != null ?
                    structureService.findById(structureComponentDto.getStructureId()) : null)
                .structureComponent(structureComponentDto.getStructureComponentId() != null ?
                    structureService.findById(structureComponentDto.getStructureComponentId()) : null)
                .structureClassification(structureComponentDto.getClassificationId() != null ?
                    structureClassificationService.findById(structureComponentDto.getClassificationId()) : null)
                .quantity(structureComponentDto.getQuantity())
                .build();
    }

    public StructureDescription toStructureDescription(StructureDescriptionDto structureDescriptionDto) {
        if (structureDescriptionDto == null) {
            return null;
        }

        return StructureDescription.builder()
                .structure(structureDescriptionDto.getId() != null ?
                        structureService.findById(structureDescriptionDto.getId()) : null)
                .descriptionStructure(structureDescriptionDto.getDescriptionStructureId() != null ?
                        structureService.findById(structureDescriptionDto.getDescriptionStructureId()) : null)
                .build();
    }

    public List<CharacterDto> toCharacterDtoList(List<CharacterX> characters) {
        if (characters == null) {
            return new ArrayList<>();
        }
        return characters.stream()
                .map(this::toCharacterDto)
                .collect(Collectors.toList());
    }

    public List<StructureClassificationDto> toStructureClassificationDtoList(List<StructureClassification> structureClassifications) {
        if (structureClassifications == null) {
            return new ArrayList<>();
        }
        return structureClassifications.stream()
                .map(this::toStructureClassificationDto)
                .collect(Collectors.toList());
    }

    public List<StructureDto> toStructureDtoList(List<Structure> structures) {
        if  (structures == null) {
            return new ArrayList<>();
        }
        return structures.stream()
                .map(this::toStructureDto)
                .collect(Collectors.toList());
    }

    public List<StructureComponentDto> toStructureComponentDtoList(List<StructureComponent> structureComponents) {
        if (structureComponents == null) {
            return new ArrayList<>();
        }
        return structureComponents.stream()
                .map(this::toStructureComponentDto)
                .collect(Collectors.toList());
    }

    public List<StructureDescriptionDto> toStructureDescriptionDtoList(List<StructureDescription> structureDescriptions) {
        if (structureDescriptions == null) {
            return new ArrayList<>();
        }
        return structureDescriptions.stream()
                .map(this::toStructureDescriptionDto)
                .collect(Collectors.toList());
    }


    public Pronunciation toPronunciation(PronunciationDto pronunciationDto) {
        if (pronunciationDto == null) {
            return null;
        }
        return Pronunciation.builder()
                .id(pronunciationDto.getId())
                .quocNgu(quocNguService.findById(pronunciationDto.getQuocNguId()))
                .build();
    }

    public QuocNgu toQuocNgu(QuocNguDto quocNguDto) {
        if (quocNguDto == null) {
            return null;
        }
        return QuocNgu.builder()
                .id(quocNguDto.getId())
                .description(quocNguDto.getDescription())
                .build();
    }


    public QuocNguDto toQuocNguDto(QuocNgu quocNgu) {
        if (quocNgu == null) {
            return null;
        }
        return QuocNguDto.builder()
                .id(quocNgu.getId())
                .description(quocNgu.getDescription())
                .build();
    }

    public PronunciationEvolution toPronunciationEvolution(PronunciationEvolutionDto pronunciationEvolutionDto) {
        if (pronunciationEvolutionDto == null) {
            return null;
        }

        PronunciationEvolutionId id = PronunciationEvolutionId.builder()
                .fromPronunciationId(pronunciationEvolutionDto.getFromPronunciationId())
                .toPronunciationId(pronunciationEvolutionDto.getToPronunciationId())
                .build();
        Pronunciation fromPronunciation = pronunciationService.findById(pronunciationEvolutionDto.getFromPronunciationId());
        Pronunciation toPronunciation = pronunciationService.findById(pronunciationEvolutionDto.getToPronunciationId());
        return PronunciationEvolution.builder()
                .id(id)
                .fromPronunciation(fromPronunciation)
                .toPronunciation(toPronunciation)
                .build();
    }

    public PronunciationEvolutionDto toPronunciationEvolutionDto(PronunciationEvolution pronunciationEvolution) {
        if (pronunciationEvolution == null) {
            return null;
        }
        PronunciationDto fromDto = toPronunciationDto(pronunciationService.findById(pronunciationEvolution.getId().getFromPronunciationId()));
        PronunciationDto toDto = toPronunciationDto(pronunciationService.findById(pronunciationEvolution.getId().getToPronunciationId()));

        return PronunciationEvolutionDto.builder()
                .fromPronunciationId(pronunciationEvolution.getId().getFromPronunciationId())
                .toPronunciationId(pronunciationEvolution.getId().getToPronunciationId())
                .fromPronunciationString(fromDto.getPronunciationString())
                .toPronunciationString(toDto.getPronunciationString())
                .build();
    }

    public Explanation toExplanation(ExplanationDto explanationDto) {
        if (explanationDto == null) {
            return null;
        }
        return Explanation.builder()
                .id(explanationDto.getId())
                .description(explanationDto.getDescription())
                .build();
    }

    public Meaning toMeaning(MeaningDto meaningDto) {
        if (meaningDto == null) {
            return null;
        }

        List<Explanation> explanations = null;
        if (meaningDto.getExplanations() != null) {
            explanations = meaningDto.getExplanations().stream()
                    .map(this::toExplanation)
                    .collect(Collectors.toList());
        }

        Meaning origin = null;
        if (meaningDto.getOriginId() != null) {
            origin = meaningService.findById(meaningDto.getOriginId());
        }

        return Meaning.builder()
                .id(meaningDto.getId())
                .origin(origin)
                .explanations(explanations)
                .build();
    }

    public MeaningExplanation toMeaningExplanation(MeaningExplanationDto meaningExplanationDto) {
        if (meaningExplanationDto == null) {
            return null;
        }

        MeaningExplanationId id = MeaningExplanationId.builder()
                .meaningId(meaningExplanationDto.getMeaningId())
                .explanationId(meaningExplanationDto.getExplanationId())
                .build();
        Meaning meaning = meaningService.findById(meaningExplanationDto.getMeaningId());
        Explanation explanation = explanationService.findById(meaningExplanationDto.getExplanationId());
        return MeaningExplanation.builder()
                .id(id)
                .meaning(meaning)
                .explanation(explanation)
                .build();
    }

    public MeaningExplanationDto toMeaningExplanationDto(MeaningExplanation meaningExplanation) {
        if (meaningExplanation == null) {
            return null;
        }
        return MeaningExplanationDto.builder()
                .meaningId(meaningExplanation.getId() == null ? null : meaningExplanation.getId().getMeaningId())
                .explanationId(meaningExplanation.getId() == null ? null : meaningExplanation.getId().getExplanationId())
                .build();
    }

    public EntityX toEntityX(EntityDto entityDto) {
        if (entityDto == null) {
            return null;
        }
//
//        Structure structure = null;
//        if (entityDto.getStructure() != null && entityDto.getStructure().getId() != null) {
//            structure = structureService.findById(entityDto.getStructure().getId());
//        }
//
//        Pronunciation pronunciation = null;
//        if (entityDto.getPronunciation() != null && entityDto.getPronunciation().getId() != null) {
//            pronunciation = pronunciationService.findById(entityDto.getPronunciation().getId());
//        }
//
//        Meaning meaning = null;
//        if (entityDto.getMeaning() != null && entityDto.getMeaning().getId() != null) {
//            meaning = meaningService.findById(entityDto.getMeaning().getId()).orElse(null);
//        }
//
//        Language language = null;
//        if (entityDto.getLanguage() != null) {
//            language = toLanguage(entityDto.getLanguage());
//        }

        return EntityX.builder()
                .id(entityDto.getId())
                .structure(entityDto.getStructureId() != null ? structureService.findById(entityDto.getStructureId()) : null)
                .pronunciation(entityDto.getPronunciationId() != null ? pronunciationService.findById(entityDto.getPronunciationId()) : null)
                .meaning(entityDto.getMeaningId() != null ? meaningService.findById(entityDto.getMeaningId()) : null)
                .language(entityDto.getLanguageId() != null ? languageService.findById(entityDto.getLanguageId()) : null)
                .description(entityDto.getDescription())
                .compound(entityDto.isCompound())
                .attested(entityDto.isAttested())
                .standardised(entityDto.isStandardised())
                .build();
    }

    public EntityComposition toEntityComposition(EntityCompositionDto dto) {
        if (dto == null) {
            return null;
        }

        EntityX parentEntity = null;
        if (dto.getParentEntityId() != null) {
            parentEntity = entityService.findById(dto.getParentEntityId());
        }

        EntityX childEntity = null;
        if (dto.getChildEntityId() != null) {
            childEntity = entityService.findById(dto.getChildEntityId());
        }

        EntityCompositionId id = EntityCompositionId.builder()
                .parentEntityId(dto.getParentEntityId())
                .childEntityId(dto.getChildEntityId())
                .position(dto.getPosition() != null ? dto.getPosition().longValue() : 0L)
                .build();

        return EntityComposition.builder()
                .id(id)
                .parentEntity(parentEntity)
                .childEntity(childEntity)
                .build();
    }

    public EntityEvolution toEntityEvolution(EntityEvolutionDto dto) {
        if (dto == null) {
            return null;
        }

        EntityX fromEntity = null;
        if (dto.getFromEntityId() != null) {
            fromEntity = entityService.findById(dto.getFromEntityId());
        }

        EntityX toEntity = null;
        if (dto.getToEntityId() != null) {
            toEntity = entityService.findById(dto.getToEntityId());
        }

        EvolutionDescription evolutionDescription = null;
        if (dto.getDescriptionId() != null) {
            evolutionDescription = evolutionDescriptionService.findById(dto.getDescriptionId());
        }

        EntityEvolutionId id = EntityEvolutionId.builder()
                .fromEntityId(dto.getFromEntityId())
                .toEntityId(dto.getToEntityId())
                .descriptionId(dto.getDescriptionId())
                .build();

        log.debug("Mapping EntityEvolutionDto to EntityEvolution: fromEntityId={}, toEntityId={}, descriptionId={}",
                dto.getFromEntityId(), dto.getToEntityId(), dto.getDescriptionId());

        return EntityEvolution.builder()
                .id(id)
                .fromEntity(fromEntity)
                .toEntity(toEntity)
                .evolutionDescription(evolutionDescription)
                .build();
    }

    public ExampleWord toExampleWord(ExampleWordDto exampleWordDto) {
        if (exampleWordDto == null) {
            return null;
        }

        Example example = null;
        if (exampleWordDto.getExampleId() != null) {
            example = exampleService.findById(exampleWordDto.getExampleId());
        }
        EntityX entity = null;
        if (exampleWordDto.getEntityId() != null) {
            entity = entityService.findById(exampleWordDto.getEntityId());
        }
        return ExampleWord.builder()
                .exampleWordId(ExampleWordId.builder()
                        .exampleId(exampleWordDto.getExampleId())
                        .entityId(exampleWordDto.getEntityId())
                        .position(exampleWordDto.getPosition() != null ? exampleWordDto.getPosition().longValue() : 0L)
                        .build())
                .example(example)
                .entity(entity)
                .build();

    }

    public Example toExample(ExampleDto exampleDto) {
        if (exampleDto == null) {
            return null;
        }
        return Example.builder()
                .id(exampleDto.getId())
                .source(exampleDto.getSourceId() != null ? sourceService.findById(exampleDto.getSourceId()) : null)
                .page(exampleDto.getPage())
                .build();
    }

    public List<PronunciationDto> toPronunciationDtoList(List<Pronunciation> pronunciations) {
        if (pronunciations == null) {
            return new ArrayList<>();
        }
        return pronunciations.stream()
                .map(this::toPronunciationDto)
                .collect(Collectors.toList());
    }

    public List<MeaningExplanationDto> toMeaningExplanationDtoList(List<MeaningExplanation> meaningExplanations) {
        if (meaningExplanations == null) {
            return new ArrayList<>();
        }
        return meaningExplanations.stream()
                .map(this::toMeaningExplanationDto)
                .collect(Collectors.toList());
    }

    public List<EntityComposition> toEntityCompositionList(List<EntityCompositionDto> compositionDtos) {
        if (compositionDtos == null) {
            return new ArrayList<>();
        }
        return compositionDtos.stream()
                .map(this::toEntityComposition)
                .collect(Collectors.toList());
    }

    public List<EntityEvolution> toEntityEvolutionList(List<EntityEvolutionDto> evolutionDtos) {
        if (evolutionDtos == null) {
            return new ArrayList<>();
        }
        return evolutionDtos.stream()
                .map(this::toEntityEvolution)
                .collect(Collectors.toList());
    }

    public List<ExampleWordDto> toExampleWordDtoList(List<ExampleWord> exampleWords) {
        if (exampleWords == null) {
            return new ArrayList<>();
        }
        return exampleWords.stream()
                .map(this::toExampleWordDto)
                .collect(Collectors.toList());
    }

    public List<PronunciationEvolutionDto> toPronunciationEvolutionDtoList(List<PronunciationEvolution> pronunciationEvolutions) {
        if (pronunciationEvolutions == null) {
            return new ArrayList<>();
        }
        return pronunciationEvolutions.stream()
                .map(this::toPronunciationEvolutionDto)
                .collect(Collectors.toList());
    }

    public ImageDto toImageDto(Image image) {
        if (image == null) {
            return null;
        }
        return ImageDto
                .builder()
                .id(image.getId())
                .sourceId(image.getSource() != null ? image.getSource().getId() : null)
                .page(image.getPage())
                .link(image.getLink())
                .sourceNameQngu(image.getSource() != null ? image.getSource().getNameQngu() : null)
                .sourceNameHnom(image.getSource() != null ? image.getSource().getNameHnom() : null)
                .authorHnom(image.getSource() != null ? image.getSource().getAuthorHnom() : null)
                .authorQngu(image.getSource() != null ? image.getSource().getAuthorQngu() : null)
                .writerHnom(image.getSource() != null ? image.getSource().getWriterHnom() : null)
                .writerQngu(image.getSource() != null ? image.getSource().getWriterQngu() : null)
                .build();
    }

    public Image toImage(ImageDto imageDto) {
        if (imageDto == null) {
            return null;
        }
        Source source = imageDto.getSourceId() != null ? sourceService.findById(imageDto.getSourceId()) : null;
        return Image
                .builder()
                .id(imageDto.getId())
                .source(source)
                .page(imageDto.getPage())
                .link(imageDto.getLink())
                .build();
    }

    public MarkDto toMarkDto(Mark mark) {
        if (mark == null) {
            return null;
        }
        return MarkDto
                .builder()
                .imageId(mark.getId() != null ? mark.getId().getImageId() : null)
                .entityId(mark.getId() != null ? mark.getId().getEntityId() : null)
                .x(mark.getX())
                .y(mark.getY())
                .width(mark.getWidth())
                .height(mark.getHeight())
                .image(mark.getImage() != null ? toImageDto(mark.getImage()) : null)
                .entityString(mark.getEntity() != null ?
                        entityService.getQnguStringById(mark.getEntity().getId()) + " " +
                                entityService.getQnguStringById(mark.getEntity().getId()) :
                        null)
                .build();
    }

    public Mark toMark(MarkDto markDto) {
        if (markDto == null) {
            return null;
        }
        MarkId markId = MarkId.builder()
                .imageId(markDto.getImageId())
                .entityId(markDto.getEntityId())
                .build();
        Image image = markDto.getImageId() != null ? imageService.findById(markDto.getImageId()) : null;
        EntityX entity = markDto.getEntityId() != null ? entityService.findById(markDto.getEntityId()) : null;
        return Mark.builder()
                .id(markId)
                .image(image)
                .entity(entity)
                .x(markDto.getX())
                .y(markDto.getY())
                .width(markDto.getWidth())
                .height(markDto.getHeight())
                .build();
    }
}

