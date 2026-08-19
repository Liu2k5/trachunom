import {ViewConfig} from '@vaadin/hilla-file-router/types.js';
import {useEffect, useState, useMemo} from 'react';
import {AutoForm, AutoGrid} from "@vaadin/hilla-react-crud";
import {ComboBox, GridColumn, TextField} from "@vaadin/react-components";
import RadicalModel from 'Frontend/generated/com/liu/trachunom/entity/character/RadicalModel';
import RadicalDtoModel from "Frontend/generated/com/liu/trachunom/dto/RadicalDtoModel";
import RadicalDto from "Frontend/generated/com/liu/trachunom/dto/RadicalDto";
import Radical from 'Frontend/generated/com/liu/trachunom/entity/character/Radical';
import * as RadicalEndpoint from 'Frontend/generated/RadicalEndpoint';
import * as RadicalService from 'Frontend/generated/RadicalService';
import * as SourceEndpoint from 'Frontend/generated/SourceEndpoint';
import * as SourceService from 'Frontend/generated/SourceService';
import * as LanguageEndpoint from 'Frontend/generated/LanguageEndpoint';
import * as LanguageService from 'Frontend/generated/LanguageService';
import * as StyleEndpoint from 'Frontend/generated/StyleEndpoint';
import * as StyleService from 'Frontend/generated/StyleService';
import * as CharacterEndpoint from 'Frontend/generated/CharacterEndpoint';
import * as CharacterService from "Frontend/generated/CharacterService";
import * as TradSimpStandardEndpoint from 'Frontend/generated/TradSimpStandardEndpoint';
import * as TradSimpStandardService from "Frontend/generated/TradSimpStandardService";
import * as StructureEndpoint from 'Frontend/generated/StructureEndpoint';
import * as StructureService from 'Frontend/generated/StructureService';
import * as StructureComponentEndpoint from 'Frontend/generated/StructureComponentEndpoint';
import * as StructureComponentService from 'Frontend/generated/StructureComponentService';
import * as StructureClassificationService from 'Frontend/generated/StructureClassificationService';
import * as EntityService from 'Frontend/generated/EntityService';

import * as EntityMapper from 'Frontend/generated/EntityMapper';
import SourceDtoModel from "Frontend/generated/com/liu/trachunom/dto/SourceDtoModel";
import SourceModel from "Frontend/generated/com/liu/trachunom/entity/evidence/SourceModel";
import Source from "Frontend/generated/com/liu/trachunom/entity/evidence/Source";
import LanguageModel from "Frontend/generated/com/liu/trachunom/entity/entity/LanguageModel";
import LanguageDtoModel from "Frontend/generated/com/liu/trachunom/dto/LanguageDtoModel";
import Language from "Frontend/generated/com/liu/trachunom/entity/entity/Language";
import StyleModel from "Frontend/generated/com/liu/trachunom/entity/evidence/StyleModel";
import StyleDtoModel from "Frontend/generated/com/liu/trachunom/dto/StyleDtoModel";
import Style from "Frontend/generated/com/liu/trachunom/entity/evidence/Style";
import CharacterModel from "Frontend/generated/com/liu/trachunom/entity/character/CharacterXModel";
import CharacterDtoModel from "Frontend/generated/com/liu/trachunom/dto/CharacterDtoModel";
import Character from "Frontend/generated/com/liu/trachunom/entity/character/CharacterX";
import TradSimpStandardModel from "Frontend/generated/com/liu/trachunom/entity/character/TradSimpStandardModel";
import TradSimpStandardDtoModel from "Frontend/generated/com/liu/trachunom/dto/TradSimpStandardDtoModel";
import TradSimpStandard from "Frontend/generated/com/liu/trachunom/entity/character/TradSimpStandard";
import Structure from "Frontend/generated/com/liu/trachunom/entity/structure/Structure";
import StructureDto from "Frontend/generated/com/liu/trachunom/dto/StructureDto";
import StructureComponent from "Frontend/generated/com/liu/trachunom/entity/structure/StructureComponent";
import StructureComponentDto from "Frontend/generated/com/liu/trachunom/dto/StructureComponentDto";
import StructureComponentModel from "Frontend/generated/com/liu/trachunom/entity/structure/StructureComponentModel";
import StructureComponentDtoModel from "Frontend/generated/com/liu/trachunom/dto/StructureComponentDtoModel";
import StructureDescription from "Frontend/generated/com/liu/trachunom/entity/structure/StructureDescription";
import StructureDescriptionDto from "Frontend/generated/com/liu/trachunom/dto/StructureDescriptionDto";
import StructureDescriptionModel from "Frontend/generated/com/liu/trachunom/entity/structure/StructureDescriptionModel";
import StructureDescriptionDtoModel from "Frontend/generated/com/liu/trachunom/dto/StructureDescriptionDtoModel";
import * as StructureDescriptionEndpoint from 'Frontend/generated/StructureDescriptionEndpoint';
import * as StructureDescriptionService from 'Frontend/generated/StructureDescriptionService';
import StructureModel from "Frontend/generated/com/liu/trachunom/entity/structure/StructureModel";
import StructureDtoModel from "Frontend/generated/com/liu/trachunom/dto/StructureDtoModel";
import StructureClassification from "Frontend/generated/com/liu/trachunom/entity/structure/StructureClassification";
import StructureClassificationDto from "Frontend/generated/com/liu/trachunom/dto/StructureClassificationDto";
import PronunciationModel from "Frontend/generated/com/liu/trachunom/entity/pronunciation/PronunciationModel";
import PronunciationDtoModel from "Frontend/generated/com/liu/trachunom/dto/PronunciationDtoModel";
import Pronunciation from "Frontend/generated/com/liu/trachunom/entity/pronunciation/Pronunciation";
import * as PronunciationEndpoint from 'Frontend/generated/PronunciationEndpoint';
import * as PronunciationService from 'Frontend/generated/PronunciationService';
import {
    EvolutionDescriptionService,
    ExampleService,
    ExampleWordService,
    PronunciationEvolutionEndpoint,
    PronunciationEvolutionService,
    QuocNguEndpoint,
    QuocNguService, StructureTypeService,
} from "Frontend/generated/endpoints";
import QuocNguModel from "Frontend/generated/com/liu/trachunom/entity/pronunciation/QuocNguModel";
import QuocNguDtoModel from "Frontend/generated/com/liu/trachunom/dto/QuocNguDtoModel";
import QuocNgu from "Frontend/generated/com/liu/trachunom/entity/pronunciation/QuocNgu";
import PronunciationEvolutionModel from "Frontend/generated/com/liu/trachunom/entity/pronunciation/PronunciationEvolutionModel";
import PronunciationEvolutionDtoModel from "Frontend/generated/com/liu/trachunom/dto/PronunciationEvolutionDtoModel";
import PronunciationEvolution from "Frontend/generated/com/liu/trachunom/entity/pronunciation/PronunciationEvolution";
import ExplanationModel from "Frontend/generated/com/liu/trachunom/entity/meaning/ExplanationModel";
import ExplanationDtoModel from "Frontend/generated/com/liu/trachunom/dto/ExplanationDtoModel";
import Explanation from "Frontend/generated/com/liu/trachunom/entity/meaning/Explanation";
import ExplanationDto from "Frontend/generated/com/liu/trachunom/dto/ExplanationDto";
import Meaning from "Frontend/generated/com/liu/trachunom/entity/meaning/Meaning";
import MeaningModel from "Frontend/generated/com/liu/trachunom/entity/meaning/MeaningModel";
import MeaningDtoModel from "Frontend/generated/com/liu/trachunom/dto/MeaningDtoModel";
import MeaningDto from "Frontend/generated/com/liu/trachunom/dto/MeaningDto";
import * as ExplanationService from 'Frontend/generated/ExplanationService';
import * as ExplanationEndpoint from 'Frontend/generated/ExplanationEndpoint';
import * as MeaningService from 'Frontend/generated/MeaningService';
import * as MeaningEndpoint from 'Frontend/generated/MeaningEndpoint';
import MeaningExplanation from "Frontend/generated/com/liu/trachunom/entity/meaning/MeaningExplanation";
import MeaningExplanationModel from "Frontend/generated/com/liu/trachunom/entity/meaning/MeaningExplanationModel";
import MeaningExplanationDto from "Frontend/generated/com/liu/trachunom/dto/MeaningExplanationDto";
import MeaningExplanationDtoModel from "Frontend/generated/com/liu/trachunom/dto/MeaningExplanationDtoModel";
import * as MeaningExplanationService from 'Frontend/generated/MeaningExplanationService';
import * as MeaningExplanationEndpoint from 'Frontend/generated/MeaningExplanationEndpoint';
import EntityX from "Frontend/generated/com/liu/trachunom/entity/entity/EntityX";
import EntityDto from "Frontend/generated/com/liu/trachunom/dto/EntityDto";
import EntityDtoModel from "Frontend/generated/com/liu/trachunom/dto/EntityDtoModel";
import * as EntityEndpoint from 'Frontend/generated/EntityEndpoint';
import EntityComposition from "Frontend/generated/com/liu/trachunom/entity/entity/EntityComposition";
import EntityCompositionModel from "Frontend/generated/com/liu/trachunom/entity/entity/EntityCompositionModel";
import EntityCompositionDto from "Frontend/generated/com/liu/trachunom/dto/EntityCompositionDto";
import EntityCompositionDtoModel from "Frontend/generated/com/liu/trachunom/dto/EntityCompositionDtoModel";
import * as EntityCompositionEndpoint from 'Frontend/generated/EntityCompositionEndpoint';
import EntityEvolution from "Frontend/generated/com/liu/trachunom/entity/entity/EntityEvolution";
import EntityEvolutionModel from "Frontend/generated/com/liu/trachunom/entity/entity/EntityEvolutionModel";
import EntityEvolutionDto from "Frontend/generated/com/liu/trachunom/dto/EntityEvolutionDto";
import EntityEvolutionDtoModel from "Frontend/generated/com/liu/trachunom/dto/EntityEvolutionDtoModel";
import * as EntityEvolutionEndpoint from 'Frontend/generated/EntityEvolutionEndpoint';
import Example from "Frontend/generated/com/liu/trachunom/entity/example/Example";
import ExampleModel from "Frontend/generated/com/liu/trachunom/entity/example/ExampleModel";
import ExampleWord from "Frontend/generated/com/liu/trachunom/entity/example/ExampleWord";
import * as ExampleEndpoint from 'Frontend/generated/ExampleEndpoint';
import * as ExampleWordEndpoint from 'Frontend/generated/ExampleWordEndpoint';
import ExampleDtoModel from "Frontend/generated/com/liu/trachunom/dto/ExampleDtoModel";
import ExampleWordDto from "Frontend/generated/com/liu/trachunom/dto/ExampleWordDto";
import ExampleDto from "Frontend/generated/com/liu/trachunom/dto/ExampleDto";
import ExampleWordDtoModel from "Frontend/generated/com/liu/trachunom/dto/ExampleWordDtoModel";
import {HnomStringByExampleId} from "Frontend/utils/entityUtils";
import PronunciationDto from "Frontend/generated/com/liu/trachunom/dto/PronunciationDto";
import EvolutionDescription from "Frontend/generated/com/liu/trachunom/entity/entity/EvolutionDescription";
import StructureType from "Frontend/generated/com/liu/trachunom/entity/structure/StructureType";

import { ImagePosUtil } from "Frontend/utils/imageUtils";
import { ImageService, MarkService, ImageEndpoint, MarkEndpoint } from "Frontend/generated/endpoints";
import ImageModel from "Frontend/generated/com/liu/trachunom/entity/evidence/ImageModel";
import MarkModel from "Frontend/generated/com/liu/trachunom/entity/evidence/MarkModel";
import ImageDtoModel from "Frontend/generated/com/liu/trachunom/dto/ImageDtoModel";
import MarkDtoModel from "Frontend/generated/com/liu/trachunom/dto/MarkDtoModel";
import Image from "Frontend/generated/com/liu/trachunom/entity/evidence/Image";
import Mark from "Frontend/generated/com/liu/trachunom/entity/evidence/Mark";
import ImageDto from "Frontend/generated/com/liu/trachunom/dto/ImageDto";
import MarkDto from "Frontend/generated/com/liu/trachunom/dto/MarkDto";

export const config: ViewConfig = {
    menu: {order: 2, icon: 'la la-book'},
    title: 'Quản Lý Từ Điển',
    route: '/admin/dictionary-management',
    loginRequired: true,
};

interface TabProps {
    label: string,
    active: boolean,
    onClick: () => void,
    // key?: string
}

const Tab = ({label, active, onClick}: TabProps) => (
    <button
        onClick={onClick}
        style={{
            padding: '12px 24px',
            background: active ? '#667eea' : 'transparent',
            color: active ? 'white' : '#666',
            border: 'none',
            borderBottom: active ? '3px solid #667eea' : '3px solid transparent',
            cursor: 'pointer',
            fontSize: '16px',
            fontWeight: active ? '600' : '400',
            transition: 'all 0.3s ease',
        }}
    >
        {label}
    </button>
);

export default function DictionaryManagementView() {
    const [activeTab, setActiveTab] = useState('basics');

    const tabs = [
        {id: 'basics', label: 'Cơ bản'},
        {id: 'characters', label: 'Ký tự'},
        {id: 'structures', label: 'Cấu tạo'},
        {id: 'pronunciations', label: 'Phát âm'},
        {id: 'meanings', label: 'Ý nghĩa'},
        {id: 'entities', label: 'Thực thể'},
        {id: 'examples', label: 'Ví dụ'},
        {id: 'addition', label: 'Bổ sung'},
    ];


    return (
        <div
            style={{
                width: '100%',
                minHeight: '50px',
                background: '#f5f5f5',
                fontFamily: 'sans-serif',
            }}
            onMouseMove={(e) => {
                e.currentTarget.style.height = '300px';
            }}
            onMouseOut={(e) => {
                e.currentTarget.style.height = '';
            }}
        >
            {/* Header */}
            <div
                style={{
                    background: 'white',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                    marginBottom: '20px',
                }}
            >
                <div
                    style={{
                        maxWidth: '1400px',
                        margin: '0 auto',
                        padding: '20px',
                    }}
                >
                    <h1
                        style={{
                            color: '#667eea',
                            margin: '0 0 20px 0',
                            fontSize: '28px',
                        }}
                    >
                        Quản Lý Từ Điển Chữ Nôm
                    </h1>

                    {/* Tabs */}
                    <div
                        style={{
                            display: 'flex',
                            gap: '5px',
                            borderBottom: '1px solid #e0e0e0',
                        }}
                    >
                        {tabs.map((tab) => (
                            <Tab
                                key={tab.id}
                                label={tab.label}
                                active={activeTab === tab.id}
                                onClick={() => setActiveTab(tab.id)}
                            />
                        ))}
                    </div>
                </div>
            </div>

            {/* Content */}
            <div
                style={{
                    // maxWidth: '1400px',
                    margin: '0 auto',
                    // padding: '20px',
                }}
            >
                <div
                    style={{
                        background: 'white',
                        borderRadius: '8px',
                        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                        padding: '10px',
                        minHeight: '500px',
                    }}
                >
                    {activeTab === 'basics' && (
                        <BasicsTabContent />
                    )}

                    {activeTab === 'characters' && (
                        <CharactersTabContent />
                    )}

                    {activeTab === 'structures' && (
                        <StructureTabContent />
                    )}

                    {activeTab === 'pronunciations' && (
                        <PronunciationTabContent />
                    )}

                    {activeTab === 'meanings' && (
                        <MeaningTabContent />
                    )}

                    {activeTab === 'entities' && (
                        <EntityTabContent />
                    )}

                    {activeTab === 'examples' && (
                        <ExampleTabContent />
                    )}

                    {activeTab === 'addition' && (
                        <AdditionTabContent />
                    )}
                </div>
            </div>
        </div>
    );
}

const BasicsTabContent = () => {
    const [allStyles, setAllStyles] = useState<Style[] | undefined>(undefined);
    useEffect(() => {
        StyleService.findAll()
        .then(data => data?.filter(o => o !== undefined))
        .then(setAllStyles);
    }, []);

    const [selectedRadical, setSelectedRadical] = useState<Radical | undefined | null>(null);
    const [seletedRadicalDto, setSelectedRadicalDto] = useState<any>(null);
    const [radicals, setRadicals] = useState<Radical[] | []>([]);
    const [sources, setSources] = useState<Source[]>([]);
    const [languages, setLanguages] = useState<Language[]>([]);
    const [styles, setStyles] = useState<Style[]>([]);
    useEffect(() => {
        EntityMapper.toRadicalDto(selectedRadical ?? undefined).then(dto => setSelectedRadicalDto(dto))
            .catch(error => console.error('Error mapping Radical to DTO:', error));
    }, [selectedRadical]);
    const refreshRadicalTrigger = () => {
        RadicalService.findAll().then(data => data?.filter(o => o !== undefined))
            .then(data => setRadicals(data || []));
    };
    const refreshSourceTrigger = () => {
        SourceService.findAll().then(data => data?.filter(o => o !== undefined))
            .then(data => setSources(data || []));
    };
    const refreshLanguageTrigger = () => {
        LanguageService.findAll().then(data => data?.filter(o => o !== undefined))
            .then(data => setLanguages(data || []));
    };
    const refreshStyleTrigger = () => {
        StyleService.findAll().then(data => data?.filter(o => o !== undefined))
            .then(data => setStyles(data || []));
    };
    useEffect(() => {
        refreshRadicalTrigger();
        refreshSourceTrigger();
        refreshLanguageTrigger();
        refreshStyleTrigger();
    }, []);

    const deleteRadicalRenderer = ({item}: {item: Radical }) => {
        const handleDelete = async () => {
            if (item.id) {
                try {
                    await RadicalEndpoint.delete(item.id);
                    refreshRadicalTrigger();
                    if (selectedRadical?.id === item.id) {
                        setSelectedRadical(null);
                    }
                } catch (error) {
                    console.error('Error deleting Radical:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red',
                    color: 'white',
                    border: 'none',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };
    const [selectedSource, setSelectedSource] = useState<Source | undefined | null>(null);
    const [selectedSourceDto, setSelectedSourceDto] = useState<any>(null);
    useEffect(() => {
        EntityMapper.toSourceDto(selectedSource ?? undefined).then(dto => setSelectedSourceDto(dto))
            .catch(error => console.error('Error mapping Source to DTO:', error));
    }, [selectedSource]);
    const deleteSourceRenderer = ({item}: {item: Source }) => {
        const handleDelete = async () => {
            if (item.id) {
                try {
                    await SourceEndpoint.delete(item.id);
                    refreshSourceTrigger();
                    if (selectedSource?.id === item.id) {
                        setSelectedSource(null);
                    }
                } catch (error) {
                    console.error('Error deleting Source:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red',
                    color: 'white',
                    border: 'none',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };
    const [selectedLanguage, setSelectedLanguage] = useState<Language | undefined | null>(null);
    const [selectedLanguageDto, setSelectedLanguageDto] = useState<any>(null);
    useEffect(() => {
        EntityMapper.toLanguageDto(selectedLanguage ?? undefined).then(dto => setSelectedLanguageDto(dto))
            .catch(error => console.error('Error mapping Language to DTO:', error));
    }, [selectedLanguage]);
    const deleteLanguageRenderer = ({item} : {item: Language}) => {
        const handleDelete = async () => {
            if (item.id) {
                try {
                    await LanguageEndpoint.delete(item.id);
                    refreshLanguageTrigger();
                    if (selectedLanguage?.id === item.id) {
                        setSelectedLanguage(null);
                    }
                } catch (error) {
                    console.error('Error deleting Language:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red',
                    color: 'white',
                    border: 'none',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    }
    const [selectedStyle, setSelectedStyle] = useState<Style | undefined | null>(null);
    const [selectedStyleDto, setSelectedStyleDto] = useState<any>(null);
    useEffect(() => {
        EntityMapper.toStyleDto(selectedStyle ?? undefined).then(dto => setSelectedStyleDto(dto))
            .catch(error => console.error('Error mapping Style to DTO:', error));
    }, [selectedStyle]);
    const deleteStyleRenderer = ({item}: {item: any}) => {
        const handleDelete = async () => {
            if (item.id) {
                try {
                    await StyleEndpoint.delete(item.id);
                    refreshStyleTrigger();
                    if (selectedStyle?.id === item.id) {
                        setSelectedStyle(null);
                    }
                } catch (error) {
                    console.error('Error deleting Style:', error);
                }
            }
        }
        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red',
                    color: 'white',
                    border: 'none',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        )
    }

    return (
        <div
        style={{
            display: 'grid',
            gridTemplateColumns: '3fr 1fr 3fr 1fr',
            gridGap: '20px',
        }}
        >
            {/* TODO: Add management grids for Language, Style, Source, etc. */}
            <AutoGrid service={RadicalService}
                      items={radicals}
                      model={RadicalModel}
                      selectedItems={[selectedRadical]}
                      onActiveItemChanged={i => setSelectedRadical(i.detail.value)}
                      columnOptions={{
                          radicalUnicode: {header: 'U bộ thủ'},
                          unicode: {header: 'Unicode'},
                          strokeNumber: {header: 'Số nét'},
                      }}
                      customColumns={[
                          <GridColumn key="del-radical" header="Xóa" renderer={deleteRadicalRenderer} />,
                      ]}
                      hiddenColumns={['string']}
            />

            <AutoForm service={RadicalEndpoint}
                      model={RadicalDtoModel}
                      item={seletedRadicalDto}
                      onSubmitSuccess={() => {
                          setSelectedRadicalDto(null);
                           refreshRadicalTrigger();
                      }}
                      onSubmitError={(error: any) => window.alert('Lỗi khi lưu bộ thủ: ' + error.error.message)}
                        fieldOptions={{
                            radicalUnicode: {label: 'Unicode bộ thủ'},
                            unicode: {label: 'Unicode'},
                            strokeNumber: {label: 'Số nét'},}
                        }
            />
            
            <AutoGrid service={SourceService}
                      items={sources}
                      model={SourceModel}
                      selectedItems={[selectedSource]}
                      onActiveItemChanged={i => setSelectedSource(i.detail.value)}
                      columnOptions={{
                          nameQngu: {header: 'Tên (QN)'},
                          nameHnom: {header: 'Tên (HN)'},
                          fullNameQngu: {header: 'Tên đầy đủ (QN)'},
                          fullNameHnom: {header: 'Tên đầy đủ (HN)'},
                          authorQngu: {header: 'Tác giả (QN)'},
                          authorHnom: {header: 'Tác giả (HN)'},
                          writerQngu: {header: 'Người chép (QN)'},
                          writerHnom: {header: 'Người chép (HN)'},
                          style: {header: 'Phong cách'},
                          startYear: {header: 'Năm bắt đầu'},
                          endYear: {header: 'Năm kết thúc'},
                          // description: {header: 'Mô tả', width: '200px'},
                      }}
                      customColumns={[
                            <GridColumn key="del-source" header="Xóa" renderer={deleteSourceRenderer} />
                      ]}
                      hiddenColumns={['description']}
            />

            <AutoForm service={SourceEndpoint}
                      model={SourceDtoModel}
                      item={selectedSourceDto}
                      onSubmitSuccess={() => {
                          setSelectedSourceDto(null);
                           refreshSourceTrigger();
                      }}
                      style={{maxHeight:'450px', overflow:'auto'}}
                      onSubmitError={(error: any) => window.alert('Lỗi khi lưu nguồn: ' + error.error.message)}
                      fieldOptions={{
                          nameQngu: {label: 'Tên (Quốc ngữ)'},
                          nameHnom: {label: 'Tên (Hán Nôm)'},
                          fullNameQngu: {label: 'Tên đầy đủ (Quốc ngữ)'},
                          fullNameHnom: {label: 'Tên đầy đủ (Hán Nôm)'},
                          authorQngu: {label: 'Tác giả (Quốc ngữ)'},
                          authorHnom: {label: 'Tác giả (Hán Nôm)'},
                          writerQngu: {label: 'Người chép (Quốc ngữ)'},
                          writerHnom: {label: 'Người chép (Hán Nôm)'},
                          styleId: {
                              label: 'Phong cách',
                              renderer: ({field} : any) => (
                                  <ComboBox
                                      {...field}
                                      label="Phong cách"
                                      items={allStyles}
                                      itemLabelPath="description"
                                      itemValuePath="id"
                                  />
                              )
                          },
                          startYear: {label: 'Năm bắt đầu'},
                          endYear: {label: 'Năm kết thúc'},
                          description: {label: 'Mô tả'},
                      }}
                      hiddenFields={['styleDescription']}
            />

            <AutoGrid service={LanguageService}
                      items={languages}
                      model={LanguageModel}
                      selectedItems={[selectedLanguage]}
                      onActiveItemChanged={i => setSelectedLanguage(i.detail.value)}
                      columnOptions={{
                          abbreviation: {header: 'Viết tắt'},
                      }}
                      customColumns={[
                          <GridColumn key="del-lang" header="Xóa" renderer={deleteLanguageRenderer} />
                      ]}
            />

            <AutoForm service={LanguageEndpoint}
                      model={LanguageDtoModel}
                      item={selectedLanguageDto}
                      onSubmitSuccess={() => {
                          setSelectedLanguageDto(null);
                           refreshLanguageTrigger();
                      }}
                      onSubmitError={(error: any) => window.alert('Lỗi khi lưu ngôn ngữ: ' + error.error.message)}
                      fieldOptions={{
                          abbreviation: {label: 'Viết tắt'},
                      }}
            />

            {/* <AutoGrid service={StyleService}
                      items={styles}
                      model={StyleModel}
                      selectedItems={[selectedStyle]}
                      onActiveItemChanged={i => setSelectedStyle(i.detail.value)}
                      columnOptions={{
                          description: {header: 'Phong cách'},
                      }}
                      customColumns={[
                          <GridColumn key="del-style" header="Xóa" renderer={deleteStyleRenderer} />
                      ]}
            />

            <AutoForm service={StyleEndpoint}
                      model={StyleDtoModel}
                      item={selectedStyleDto}
                      onSubmitSuccess={() => {
                          setSelectedStyleDto(null);
                           refreshStyleTrigger();
                      }}
                      onSubmitError={(error: any) => window.alert('Lỗi khi lưu phong cách: ' + error.error.message)}
                      fieldOptions={{
                          description: {label: 'Phong cách'},
                      }}
            /> */}
        </div>
    );
};

const CharactersTabContent = () => {
    const [selectedCharacter, setSelectedCharacter] = useState<Character | undefined | null>(null);
    const [seletedCharacterDto, setSelectedCharacterDto] = useState<any>(null);
    const [selectedTradSimpStandard, setSelectedTradSimpStandard] = useState<TradSimpStandard | undefined | null>(null);
    const [seletedTradSimpStandardDto, setSelectedTradSimpStandardDto] = useState<any>(null);
    const [characters, setCharacters] = useState<Character[]>([]);
    const [tradSimpStandards, setTradSimpStandards] = useState<TradSimpStandard[]>([]);

    useEffect(() => {
        EntityMapper.toCharacterDto(selectedCharacter ?? undefined).then(dto => setSelectedCharacterDto(dto))
            .catch(error => console.error('Error mapping Character to DTO:', error));
    }, [selectedCharacter]);
    useEffect(() => {
        EntityMapper.toTradSimpStandardDto(selectedTradSimpStandard ?? undefined).then(dto => setSelectedTradSimpStandardDto(dto))
            .catch(error => console.error('Error mapping Standard to DTO:', error));
    }, [selectedTradSimpStandard]);
    const refreshCharacterTrigger = () => {
        CharacterService.findAll().then(data => data?.filter(o => o !== undefined))
            .then(data => setCharacters(data || []));
    };
    const refreshTradSimpStandardTrigger = () => {
        TradSimpStandardService.findAll().then(data => data?.filter(o => o !== undefined))
            .then(data => setTradSimpStandards(data || []));
    };
    useEffect(() => {
        refreshCharacterTrigger();
        refreshTradSimpStandardTrigger();
    }, []);

    const deleteCharacterRenderer = ({item}: {item: Character }) => {
        const handleDelete = async () => {
            if (item.unicode) {
                try {
                    await CharacterEndpoint.delete(item.unicode);
                    refreshCharacterTrigger();
                    if (selectedCharacter?.unicode === item.unicode) {
                        setSelectedCharacter(null);
                    }
                } catch (error) {
                    console.error('Error deleting Character:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red',
                    color: 'white',
                    border: 'none',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };

    const deleteTradSimpStandardRenderer = ({item}: {item: TradSimpStandard }) => {
        const handleDelete = async () => {
            if (item.id) {
                try {
                    await TradSimpStandardEndpoint.delete(item.id);
                    refreshTradSimpStandardTrigger();
                    if (selectedTradSimpStandard?.id === item.id) {
                        setSelectedTradSimpStandard(null);
                    }
                } catch (error) {
                    console.error('Error deleting TradSimpStandard:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red',
                    color: 'white',
                    border: 'none',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };

    const [radicals, setRadicals] = useState<Radical[] | undefined | null>(null);
    useEffect(() => {
        RadicalService.findAll().then(EntityMapper.toRadicalDtoList).then(list => {
            const tempList : RadicalDto[] = [];
            list?.forEach(radical => {
                if (radical) tempList.push(radical);
            });
            setRadicals(tempList);
        })
            .catch(error => console.error('Error fetching radicals:', error));
    }, []);

    return (
        <div
            style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gridGap: '20px',
            }}
        >
            <div>
                <AutoGrid
                    service={CharacterService}
                    items={characters}
                    model={CharacterModel}
                    selectedItems={[selectedCharacter]}
                    onActiveItemChanged={i => setSelectedCharacter(i.detail.value)}
                    columnOptions={{
                        unicode: {header: 'Unicode'},
                        additionalStrokeNumber: {header: 'Số nét phụ'},
                        totalStrokeNumber: {header: 'Tổng số nét'},
                        string: {
                            header: 'Ký tự',
                            sortable: false,
                            filterable: false
                        },
                        radical: {
                            header: 'Bộ thủ',
                            path: 'radical.string',
                        }
                    }}
                    // visibleColumns={['unicode', 'radical', 'additionalStrokeNumber', 'totalStrokeNumber',]}
                    hiddenColumns={['radicalString',]}
                    customColumns={[
                        <GridColumn path="delete" header="Xóa" renderer={deleteCharacterRenderer} />,
                    ]}
                />

                <AutoForm
                    service={CharacterEndpoint}
                    model={CharacterDtoModel}
                    item={seletedCharacterDto}
                    onSubmitSuccess={() => {
                        setSelectedCharacterDto(null);
                        refreshCharacterTrigger();
                    }}
                    onSubmitError={error => window.alert('Lỗi khi lưu ký tự: ' + error.error.message)}
                    hiddenFields={['radicalString','radicalStringByUnicode']}
                    fieldOptions={{
                        unicode: {label: 'Unicode'},
                        radical: {
                            label: 'Bộ thủ',
                            renderer:
                                ({field} : any) => {
                                    return (
                                        <ComboBox
                                            label='Bộ thủ'
                                            itemLabelPath='string'
                                            itemValuePath='id'
                                            items={radicals || []}
                                            // selectedItem={selectedCharacter?.radical}
                                            {...field}
                                        />
                                    );
                                }},
                        additionalStrokeNumber: {label: 'Số nét phụ'},
                        totalStrokeNumber: {label: 'Tổng số nét'},
                    }}
                />
            </div>
            <div>
                <AutoGrid
                    service={TradSimpStandardService}
                    items={tradSimpStandards}
                    model={TradSimpStandardModel}
                    selectedItems={[selectedTradSimpStandard]}
                    onActiveItemChanged={i => setSelectedTradSimpStandard(i.detail.value)}
                    columnOptions={{
                        traditionalCharacter: {
                            header: 'Chữ phồn thể',
                            path: 'traditionalCharacter.string',
                        },
                        simplifiedCharacter: {
                            header: 'Chữ giản thể',
                            path: 'simplifiedCharacter.string',
                        },
                    }}
                    // visibleColumns={['traditionalCharacter', 'simplifiedCharacter',]}
                    hiddenColumns={['id',]}
                    customColumns={[
                        <GridColumn key="del-trad" header={'Xóa'} renderer={deleteTradSimpStandardRenderer} />,
                    ]}
                />

                <AutoForm
                    service={TradSimpStandardEndpoint}
                    model={TradSimpStandardDtoModel}
                    item={seletedTradSimpStandardDto}
                    onSubmitSuccess={() => {
                        setSelectedTradSimpStandardDto(null);
                        refreshTradSimpStandardTrigger();
                    }}
                    onSubmitError={error => window.alert('Lỗi khi lưu chuẩn phồn/giản thể: ' + error.error.message)}
                    hiddenFields={['traditionalCharacter', 'simplifiedCharacter']}
                />
            </div>
        </div>
    );
};

const StructureTabContent = () => {

    const [selectedStructure, setSelectedStructure] = useState<Structure | undefined | null>(null);
    const [selectedStructureDto, setSelectedStructureDto] = useState<StructureDto | undefined | null>(null);
    const [selectedStructureComponent, setSelectedStructureComponent] = useState<StructureComponent | undefined | null>(null);
    const [selectedStructureComponentDto, setSelectedStructureComponentDto] = useState<StructureComponentDto | undefined | null>(null);
    const [selectedStructureDescription, setSelectedStructureDescription] = useState<StructureDescription | undefined | null>(null);
    const [selectedStructureDescriptionDto, setSelectedStructureDescriptionDto] = useState<StructureDescriptionDto | undefined | null>(null);
    const [refreshComponentsTrigger, setRefreshComponentsTrigger] = useState(false);
    const [refreshDescriptionsTrigger, setRefreshDescriptionsTrigger] = useState(false);
    const [refreshTrigger, setRefreshTrigger] = useState(false);
    // const [refreshStructureComponentsTrigger, setRefreshStructureComponentTrigger] = useState(false);
    const refreshStructureTrigger = () => {
        StructureService.findAll()
            .then((list: (Structure | undefined)[] | undefined) => {
                const tempList: Structure[] = [];
                list?.forEach((structure) => {
                    if (structure) tempList.push(structure);
                });
                setStructures(tempList);
            })
            .catch((error) => console.error('Error fetching structures:', error));
    };
    const refreshStructureComponentsTrigger = () => {
        if (!selectedStructure?.id) {
            setStructureComponents(null);
            return;
        }
        StructureComponentService.findByStructureId(selectedStructure.id)
            .then(list => {
                const tempList: StructureComponent[] = [];
                list?.forEach(component => {
                    if (component) tempList.push(component);
                });
                setStructureComponents(tempList);
            })
            .catch(error => console.error('Error fetching structure components:', error));
    };
    const refreshStructureDescriptionsTrigger = () => {
        StructureDescriptionService.findAll()
            .then(list => {
                const tempList: StructureDescription[] = [];
                list?.forEach(desc => {
                    if (desc) tempList.push(desc);
                });
                setStructureDescriptions(tempList);
            })
            .catch(error => console.error('Error fetching structure descriptions:', error));
    };

    useEffect(() => {
        EntityMapper.toStructureDto(selectedStructure ?? undefined).then(dto => setSelectedStructureDto(dto))
            .catch(error => console.error('Error mapping Structure to DTO:', error));
    }, [selectedStructure, refreshTrigger]);

    // lam moi form cua entity component khi chuyen sang structure khac, tranh viec form con du lieu cu khi chuyen sang structure moi
    useEffect(() => {
        setSelectedStructureComponent(null);
        setSelectedStructureDescription(null);
    }, [selectedStructure]);

    useEffect(() => {
        if (selectedStructureComponent) {
            // Editing existing component
            EntityMapper.toStructureComponentDto(selectedStructureComponent)
                .then(dto => {
                    setSelectedStructureComponentDto(dto);
                })
                .catch(error => console.error('Error mapping StructureComponent to DTO:', error));
        } else if (selectedStructure?.id) {
            // Creating new component - set structureId using the new method
            EntityMapper.getNewStructureComponentDtoWithStructureId(selectedStructure.id)
                .then(newDto => {
                    setSelectedStructureComponentDto(newDto);
                })
                .catch(error => console.error('Error creating new StructureComponentDto:', error));
        } else {
            // No structure selected, clear the form
            setSelectedStructureComponentDto(null);
        }
    }, [selectedStructureComponent, selectedStructure]);

    useEffect(() => {
        if (selectedStructureDescription) {
            EntityMapper.toStructureDescriptionDto(selectedStructureDescription)
                .then(dto => setSelectedStructureDescriptionDto(dto))
                .catch(error => console.error('Error mapping StructureDescription to DTO:', error));
        } else {
            EntityMapper.getNewStructureDescriptionDto()
                .then(newDto => setSelectedStructureDescriptionDto(newDto))
                .catch(error => console.error('Error creating new StructureDescriptionDto:', error));
        }
    }, [selectedStructureDescription]);

    const [structureClassifications, setStructureClassifications] = useState<StructureClassification[] | undefined | null>(null);
    useEffect(() => {
        StructureClassificationService.findAll().then(EntityMapper.toStructureClassificationDtoList).then(list => {
            const tempList : StructureClassificationDto[] = [];
            list?.forEach(classification => {
                if (classification) tempList.push(classification);
            });
            setStructureClassifications(tempList);
        })
            .catch(error => console.error('Error fetching structure classifications:', error));
    }, []);

    const [structures, setStructures] = useState<Structure[] | undefined | null>(null);
    const [structureDtos, setStructureDtos] = useState<StructureDto[] | undefined | null>(null);

    useEffect(() => {
        StructureService.findAll()
            .then((list: (Structure | undefined)[] | undefined) => {
                const tempList: Structure[] = [];
                list?.forEach((structure) => {
                    if (structure) tempList.push(structure);
                });
                setStructures(tempList);
            })
            .catch((error) => console.error('Error fetching structures:', error));
    }, [refreshTrigger]);

    useEffect(() => {
        if (structures) {
            EntityMapper.toStructureDtoList(structures)
                .then(dtos => dtos?.filter(dto => dto !== null))
                .then(dtos => {
                    const tempList: StructureDto[] = [];
                    dtos?.forEach((dto) => {
                        if (dto) tempList.push(dto);
                    });
                    return tempList;
                })
                .then(dtos => setStructureDtos(dtos));
        }
    }, [structures]);

    const [structureComponents, setStructureComponents] = useState<StructureComponent[] | undefined | null>(null);
    useEffect(() => {
        if (!selectedStructure) {
            setStructureComponents(null);
            return;
        }
        StructureComponentService.findByStructureId(selectedStructure.id)
            .then(list => {
                const tempList : StructureComponent[] = [];
                list?.forEach(component => {
                    if (component) tempList.push(component);
                });
                setStructureComponents(tempList);
            })
            .catch(error => console.error('Error fetching structure components:', error));
    }, [selectedStructure, refreshComponentsTrigger]);


    const [structureDescriptions, setStructureDescriptions] = useState<StructureDescription[] | undefined | null>(null);
    useEffect(() => {
        StructureDescriptionService.findAll()
            .then(list => {
                const tempList : StructureDescription[] = [];
                list?.forEach(desc => {
                    if (desc) tempList.push(desc);
                });
                setStructureDescriptions(tempList);
            })
            .catch(error => console.error('Error fetching structure descriptions:', error));
    }, [refreshDescriptionsTrigger]);

    const [structureTypes, setStructureTypes] = useState<StructureType[] | undefined>(undefined);
    useEffect(() => {
        StructureTypeService.findAll()
            .then(data => data?.filter(o => o != undefined))
            .then(data => setStructureTypes(data))
            .catch(error => console.error('Error loading structure types'));
    }, []);

    const deleteStructureRenderer = ({item}: {item: Structure }) => {
        const handleDelete = async () => {
            if (item.id) {
                try {
                    await StructureEndpoint.delete(item.id);
                    refreshStructureTrigger();
                    if (selectedStructure?.id === item.id) {
                        setSelectedStructure(null);
                    }
                    setRefreshTrigger(!refreshTrigger);
                } catch (error) {
                    console.error('Error deleting Structure:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red',
                    color: 'white',
                    border: 'none',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };

    const deleteStructureComponentRenderer = ({item}: {item: StructureComponent }) => {
        const handleDelete = async () => {
            if (item.id) {
                try {
                    await StructureComponentEndpoint.delete(item.id);
                    refreshStructureComponentsTrigger();
                    setRefreshComponentsTrigger(!refreshComponentsTrigger);
                    if (selectedStructureComponent?.id === item.id) {
                        setSelectedStructureComponent(null);
                    }
                } catch (error) {
                    console.error('Error deleting StructureComponent:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red',
                    color: 'white',
                    border: 'none',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };

    const deleteStructureDescriptionRenderer = ({item}: {item: StructureDescription }) => {
        const handleDelete = async () => {
            if (item.id) {
                try {
                    await StructureDescriptionEndpoint.delete(item.id);
                    refreshStructureDescriptionsTrigger();
                    setRefreshDescriptionsTrigger(!refreshDescriptionsTrigger);
                    if (selectedStructureDescription?.id === item.id) {
                        setSelectedStructureDescription(null);
                    }
                } catch (error) {
                    console.error('Error deleting StructureDescription:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red',
                    color: 'white',
                    border: 'none',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };

    return (
        <div
            style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gridGap: '20px',
            }}
        >
            <div>
                <ComboBox
                    label="Thành phần"
                    itemLabelPath="characterWithPronunciationsString"
                    itemValuePath="id"
                    items={structureDtos || []}
                    renderer={item =>
                        <span>{item.item.characterWithPronunciationsString}</span>}
                    onValueChanged={(e) => {
                        const raw = e.detail.value;
                        const id = (raw == null || raw === '') ? undefined : Number(raw);
                        if (id == null || isNaN(id)) {
                            setSelectedStructure(null);
                        } else {
                            setSelectedStructure(structures?.find(s => s.id === id) ?? null);
                        }
                }}
                />
                <AutoGrid
                    service={StructureService}
                    items={structures || []}
                    model={StructureModel}
                    selectedItems={[selectedStructure]}
                    onActiveItemChanged={i => setSelectedStructure(i.detail.value)}
                    columnOptions={{
                        id: {header: 'ID'},
                        character: {
                            header: 'Ký tự',
                            path: 'character.string',
                        },
                        structureType: {
                            header: 'Kiểu cấu tạo',
                            path: 'structureType.description'
                        }
                    }}
                    customColumns={[
                        <GridColumn key="del-structure" path="delete" header="Xóa" renderer={deleteStructureRenderer} flexGrow={0} width="90px" />,
                    ]}
                    hiddenColumns={['characterString']}
                />

                <AutoForm
                    service={StructureEndpoint}
                    model={StructureDtoModel}
                    item={selectedStructureDto}
                    onSubmitSuccess={() => {
                        // setSelectedStructureDto(null);

                        refreshStructureTrigger();
                        StructureService.findById(selectedStructureDto?.id)
                            .then(data => setSelectedStructure(data));

                        setRefreshTrigger(!refreshTrigger);
                    }}
                    fieldOptions={{
                        structureTypeId: {
                            label: 'Kiểu cấu tạo',
                            renderer: ({field}) => {
                                return (
                                    <ComboBox
                                        {...field}
                                        items={structureTypes}
                                        itemLabelPath='description'
                                        itemValuePath='id'
                                    />
                                );
                            }
                        },
                        width: {
                            label: 'Rộng',
                        },
                        height: {
                            label: 'Cao',
                        },
                        innerWidth: {
                            label: 'Rộng trong',
                        },
                        innerHeight: {
                            label: 'Cao trong',
                        },
                    }}
                    onSubmitError={error => window.alert('Lỗi khi lưu cấu tạo: ' + error.error.message)}
                    hiddenFields={['character', 'characterWithPronunciationsString']}
                />
            </div>

            <div>
                <AutoGrid
                    service={StructureComponentService}
                    model={StructureComponentModel}
                    selectedItems={[selectedStructureComponent]}
                    onActiveItemChanged={i => setSelectedStructureComponent(i.detail.value)}
                    items={structureComponents || []}
                    columnOptions={{
                        id: {
                            header: 'ID',
                            path: 'id.structureComponentId',
                        },
                        structureComponent: {
                            header: 'Thành phần',
                            path: 'structureComponent.characterString',
                        },
                        structureClassification: {
                            header: 'Phân loại',
                            path: 'structureClassification.description',
                        },
                        quantity: {header: 'Số lượng', filterable: false},
                    }}
                    customColumns={[
                        <GridColumn header="Vị trí" renderer={({item}) => {
                            const position = item.id.position;
                            if (position == null) return 'N/A';
                            return position;
                        }} />,
                        <GridColumn header="Xóa" renderer={deleteStructureComponentRenderer} />,
                    ]}
                    hiddenColumns={['structure']}
                />

                <AutoForm
                    service={StructureComponentEndpoint}
                    model={StructureComponentDtoModel}
                    item={selectedStructureComponentDto}
                    onSubmitSuccess={() => {
                        // setSelectedStructureComponentDto(null);
                        // setSelectedStructureComponent(null);

                        refreshStructureComponentsTrigger();
                        setRefreshComponentsTrigger(!refreshComponentsTrigger);
                    }}
                    onSubmitError={error => window.alert('Lỗi khi lưu thành phần cấu tạo: ' + error.error.message)}
                    fieldOptions={{
                        // structureId: {
                        //     label: 'ID Cấu tạo',
                        //     readonly: true,
                        // },
                        structureComponentId: {
                            label: 'Thành phần',
                            renderer: ({field}) => {
                                return (
                                    <ComboBox
                                        {...field}
                                        label="Thành phần"
                                        itemLabelPath="characterWithPronunciationsString"
                                        itemValuePath="id"
                                        items={structureDtos || []}
                                        renderer={item =>
                                            <span>{item.item.characterWithPronunciationsString}</span>}
                                    />
                                );
                            },
                        },
                        classificationId: {
                            label: 'Phân loại',
                            renderer: ({field}) => {
                                return (
                                    <ComboBox
                                        {...field}
                                        label="Phân loại"
                                        itemLabelPath="description"
                                        itemValuePath="id"
                                        items={structureClassifications || []}
                                    />
                                );
                            },
                        },
                        quantity: {label: 'Số lượng'},
                    }}
                    hiddenFields={['id', 'structureCharacterString', 'structureComponentCharacterString',
                            'classificationDescription', 'structure', 'structureComponent', 'structureClassification']}
                />
            </div>
            <div>

                <h3>Thành phần mô tả</h3>

                <AutoGrid
                    service={StructureDescriptionService}
                    model={StructureDescriptionModel}
                    selectedItems={[selectedStructureDescription]}
                    onActiveItemChanged={i => setSelectedStructureDescription(i.detail.value)}
                    items={structureDescriptions || []}
                    columnOptions={{
                        id: {
                            header: 'ID',
                            path: 'id.descriptionStructureId',
                        },
                        structure: {
                            header: 'Cấu tạo chính',
                            path: 'structure.characterString'
                        },
                        descriptionStructure: {
                            header: 'Mô tả',
                            path: 'descriptionStructure.characterString',
                        }
                    }}
                    customColumns={[
                        <GridColumn header="Xóa" renderer={deleteStructureDescriptionRenderer} />,
                    ]}
                />

                <AutoForm
                    service={StructureDescriptionEndpoint}
                    model={StructureDescriptionDtoModel}
                    item={selectedStructureDescriptionDto}
                    onSubmitSuccess={() => {
                        refreshStructureDescriptionsTrigger();
                        setRefreshDescriptionsTrigger(!refreshDescriptionsTrigger);
                        setSelectedStructureDescription(null);
                    }}
                    onSubmitError={error => window.alert('Lỗi khi lưu mô tả cấu tạo: ' + error.error.message)}
                    fieldOptions={{
                        id: {
                            label: 'Cấu tạo chính',
                            renderer: ({field}) => {
                                return (
                                    <ComboBox
                                        {...field}
                                        label="Cấu tạo chính"
                                        itemLabelPath="characterWithPronunciationsString"
                                        itemValuePath="id"
                                        items={structureDtos || []}
                                        renderer={item =>
                                            <span>{item.item.id + ' - ' + item.item.characterWithPronunciationsString}</span>}
                                    />
                                );
                            },
                        },
                        descriptionStructureId: {
                            label: 'Cấu tạo mô tả',
                            renderer: ({field}) => {
                                return (
                                    <ComboBox
                                        {...field}
                                        label="Cấu tạo mô tả"
                                        itemLabelPath="characterWithPronunciationsString"
                                        itemValuePath="id"
                                        items={structureDtos || []}
                                        renderer={item =>
                                            <span>{item.item.id + ' - ' + item.item.characterWithPronunciationsString}</span>}
                                    />
                                );
                            },
                        }
                    }}
                    hiddenFields={['descriptionStructureCharacterString']}
                />
            </div>
        </div>
    );
};

const PronunciationTabContent = () => {
    const [selectedQuocNgu, setSelectedQuocNgu] = useState<QuocNgu | undefined | null>(null);
    const [selectedQuocNguDto, setSelectedQuocNguDto] = useState<any>(null);
    const [selectedPronunciation, setSelectedPronunciation] = useState<Pronunciation | undefined | null>(null);
    const [selectedPronunciationDto, setSelectedPronunciationDto] = useState<any>(null);
    const [selectedPronunciationEvolution, setSelectedPronunciationEvolution] = useState<PronunciationEvolution | undefined | null>(null);
    const [selectedPronunciationEvolutionDto, setSelectedPronunciationEvolutionDto] = useState<any>(null);
    const [quocNgus, setQuocNgus] = useState<QuocNgu[]>([]);
    const [pronunciations, setPronunciations] = useState<Pronunciation[]>([]);
    const [pronunciationEvolutions, setPronunciationEvolutions] = useState<PronunciationEvolution[]>([]);

    useEffect(() => {
        EntityMapper.toQuocNguDto(selectedQuocNgu ?? undefined).then(dto => setSelectedQuocNguDto(dto))
            .catch(error => console.error('Error mapping QuocNgu to DTO:', error));
    }, [selectedQuocNgu]);

    useEffect(() => {
        EntityMapper.toPronunciationDto(selectedPronunciation ?? undefined).then(dto => setSelectedPronunciationDto(dto))
            .catch(error => console.error('Error mapping Pronunciation to DTO:', error));
    }, [selectedPronunciation]);

    useEffect(() => {
        EntityMapper.toPronunciationEvolutionDto(selectedPronunciationEvolution ?? undefined).then(dto => setSelectedPronunciationEvolutionDto(dto))
            .catch(error => console.error('Error mapping PronunciationEvolution to DTO:', error));
    }, [selectedPronunciationEvolution]);

    const refreshQuocNguTrigger = () => {
        QuocNguService.findAll()
            .then(list => list?.filter(quocNgu => quocNgu !== undefined))
            .then(list => setQuocNgus(list || []))
            .catch(error => console.error('Error fetching quoc ngus:', error));
    };
    const refreshPronunciationTrigger = () => {
        PronunciationService.findAll()
            .then(list => list?.filter(pronunciation => pronunciation !== undefined))
            .then(list => setPronunciations(list || []))
            .catch(error => console.error('Error fetching pronunciations:', error));
    };
    const refreshPronunciationEvolutionTrigger = () => {
        PronunciationEvolutionService.findAll()
            .then(list => list?.filter(pe => pe !== undefined))
            .then(list => setPronunciationEvolutions(list || []))
            .catch(error => console.error('Error fetching pronunciation evolutions:', error));
    };
    useEffect(() => {
        refreshQuocNguTrigger();
        refreshPronunciationTrigger();
        refreshPronunciationEvolutionTrigger();
    }, []);

    const deleteQuocNguRenderer = ({item}: {item: QuocNgu }) => {
        const handleDelete = async () => {
            if (item.id) {
                try {
                    await QuocNguEndpoint.delete(item.id);
                    refreshQuocNguTrigger();
                    if (selectedQuocNgu?.id === item.id) {
                        setSelectedQuocNgu(null);
                    }
                } catch (error) {
                    console.error('Error deleting QuocNgu:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red',
                    color: 'white',
                    border: 'none',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };

    const deletePronunciationRenderer = ({item}: {item: Pronunciation }) => {
        const handleDelete = async () => {
            if (item.id) {
                try {
                    await PronunciationEndpoint.delete(item.id);
                    refreshPronunciationTrigger();
                    if (selectedPronunciation?.id === item.id) {
                        setSelectedPronunciation(null);
                    }
                } catch (error) {
                    console.error('Error deleting Pronunciation:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red',
                    color: 'white',
                    border: 'none',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };

    const deletePronunciationEvolutionRenderer = ({item}: {item: PronunciationEvolution }) => {
        const handleDelete = async () => {
            if (item.id) {
                try {
                    await PronunciationEvolutionEndpoint.delete(item.id);
                    refreshPronunciationEvolutionTrigger();
                    if (selectedPronunciationEvolution?.id === item.id) {
                        setSelectedPronunciationEvolution(null);
                    }
                } catch (error) {
                    console.error('Error deleting PronunciationEvolution:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red',
                    color: 'white',
                    border: 'none',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };

    const [pronunciationDtos, setPronunciationDtos] = useState<PronunciationDto[] | undefined | null>(null);
    useEffect(() => {
        if (pronunciations) {
            EntityMapper.toPronunciationDtoList(pronunciations)
                .then(data => data?.filter(dto => dto !== undefined))
                .then(dtos => setPronunciationDtos(dtos));
        }
    }, [pronunciations]);

    return (
        <div
            style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 2fr',
                gridGap: '20px',
            }}
        >
            <div>
                <AutoGrid
                    service={QuocNguService}
                    items={quocNgus}
                    model={QuocNguModel}
                    selectedItems={[selectedQuocNgu]}
                    onActiveItemChanged={i => setSelectedQuocNgu(i.detail.value)}
                    columnOptions={{
                        id: {
                            header: 'ID',
                        },
                        description: {header: 'Hợp lệ'},
                    }}
                    customColumns={[
                        <GridColumn key="del-qn-grid" header="Xóa" renderer={deleteQuocNguRenderer} />,
                    ]}
                />
                <AutoForm
                    service={QuocNguEndpoint}
                    model={QuocNguDtoModel}
                    item={selectedQuocNguDto}
                    onSubmitSuccess={() => {
                        setSelectedQuocNguDto(null);
                        refreshQuocNguTrigger();
                    }}
                    onSubmitError={(error: any) => window.alert('Lỗi khi lưu quốc ngữ: ' + error.error.message)}
                    fieldOptions={{
                        description: {label: 'Quốc ngữ'},
                    }}
                />
            </div>
            <div>
                <AutoGrid
                    service={PronunciationService}
                    items={pronunciations}
                    model={PronunciationModel}
                    selectedItems={[selectedPronunciation]}
                    onActiveItemChanged={i => setSelectedPronunciation(i.detail.value)}
                    columnOptions={{
                        id: {
                            header: 'ID',
                        },
                        quocNgu: {
                            header: 'Phát âm',
                            path: 'string',
                        },
                    }}
                    customColumns={[
                        <GridColumn key="del-pron-grid" header="Xóa" renderer={deletePronunciationRenderer} />,
                    ]}
                    hiddenColumns={['string']}
                />
                <AutoForm
                    service={PronunciationEndpoint}
                    model={PronunciationDtoModel}
                    item={selectedPronunciationDto}
                    onSubmitSuccess={() => {
                        setSelectedPronunciationDto(null);
                        refreshPronunciationTrigger();
                    }}
                    onSubmitError={(error: any) => window.alert('Lỗi khi lưu phát âm: ' + error.error.message)}
                    fieldOptions={{
                        quocNguId: {
                            label: 'Quốc ngữ',
                            renderer: ({field} : any) => {
                                return (
                                    <ComboBox
                                        {...field}
                                        label="Quốc ngữ"
                                        itemLabelPath="description"
                                        itemValuePath="id"
                                        items={quocNgus || []}
                                        renderer={(item : any) =>
                                            <div>{item.item.id + ' - ' + item.item.description}</div>}
                                    />
                                );
                            },
                        },
                    }}
                    hiddenFields={['pronunciationString', 'characterWithPronunciationsString']}
                />
            </div>
            <div>
                <AutoGrid
                    service={PronunciationEvolutionService}
                    items={pronunciationEvolutions}
                    model={PronunciationEvolutionModel}
                    selectedItems={[selectedPronunciationEvolution]}
                    onActiveItemChanged={i => setSelectedPronunciationEvolution(i.detail.value)}
                    columnOptions={{
                        id: {
                            header: 'ID',
                            path: 'id.string',
                        },
                        fromPronunciation: {
                            header: 'Gốc',
                            path: 'fromPronunciation.string',
                        },
                        toPronunciation: {
                            header: 'Đích',
                            path: 'toPronunciation.string',
                        }
                    }}
                    customColumns={[
                        <GridColumn key="del-pevol-grid" header="Xóa" renderer={deletePronunciationEvolutionRenderer} />,
                    ]}
                />
                <AutoForm
                    service={PronunciationEvolutionEndpoint}
                    model={PronunciationEvolutionDtoModel}
                    item={selectedPronunciationEvolutionDto}
                    onSubmitSuccess={() => {
                        setSelectedPronunciationEvolution(null);
                        refreshPronunciationEvolutionTrigger();
                    }}
                    onSubmitError={(error: any) => window.alert('Lỗi lưu phát triển âm đọc: ' + error.error.message)}
                    fieldOptions={{
                        fromPronunciationId: {
                            label: 'Phát âm gốc',
                            renderer: ({field} : any) => {
                                return (
                                    <ComboBox
                                        {...field}
                                        label="Phát âm gốc"
                                        itemLabelPath="characterWithPronunciationsString"
                                        itemValuePath="id"
                                        items={pronunciationDtos || []}
                                        renderer={(item : any) =>
                                            <div>{item.item.characterWithPronunciationsString}</div>}
                                    />
                                );
                            },
                        },
                        toPronunciationId: {
                            label: 'Phát âm đích',
                            renderer: ({field} : any) => {
                                return (
                                    <ComboBox
                                        {...field}
                                        label="Phát âm đích"
                                        itemLabelPath="characterWithPronunciationsString"
                                        itemValuePath="id"
                                        items={pronunciationDtos || []}
                                        renderer={(item : any) =>
                                            <div>{item.item.id + ' - ' + item.item.characterWithPronunciationsString}</div>}
                                    />
                                );
                            }
                        }
                    }}
                    hiddenFields={['fromPronunciationString', 'toPronunciationString']}
                />
            </div>
        </div>
    );
};

const MeaningTabContent = () => {
    const [explanationTrigger, setExplanationTrigger] = useState(false);
    const [explanationGroupTrigger, setExplanationGroupTrigger] = useState(false);

    const [selectedExplanation, setSelectedExplanation] = useState<Explanation | undefined | null>(null);
    const [selectedExplanationDto, setSelectedExplanationDto] = useState<ExplanationDto | undefined | null>(null);
    const [selectedMeaning, setSelectedMeaning] = useState<Meaning | undefined | null>(null);
    const [selectedMeaningDto, setSelectedMeaningDto] = useState<MeaningDto | undefined | null>(null);
    const [selectedMeaningExplanation, setSelectedMeaningExplanation] = useState<MeaningExplanation | undefined | null>(null);
    const [selectedMeaningExplanationDto, setSelectedMeaningExplanationDto] = useState<MeaningExplanationDto | undefined | null>(null);

    const [explanations, setExplanations] = useState<Explanation[]>([]);
    const [meanings, setMeanings] = useState<Meaning[]>([]);
    const refreshExplanationTrigger = () => {
        ExplanationService.findAll().then(data => setExplanations((data || []).filter(e => e !== undefined) as Explanation[]));
    };
    const refreshMeaningTrigger = () => {
        MeaningService.findAll().then(data => setMeanings((data || []).filter(m => m !== undefined) as Meaning[]));
    };

    useEffect(() => {
        ExplanationService.findAll().then(data => setExplanations((data || []).filter(e => e !== undefined) as Explanation[]));
        MeaningService.findAll().then(data => setMeanings((data || []).filter(m => m !== undefined) as Meaning[]));
    }, [explanationTrigger, explanationGroupTrigger]);

    // Load MeaningExplanations when selectedMeaning changes
    const refreshMeaningExplanationsTrigger = () => {
        if (selectedMeaning?.id) {
            MeaningExplanationService.findByMeaning(selectedMeaning)
                .then(data => data?.filter(me => me !== undefined))
                .then(data => {
                    if (data) setMeaningExplanations(data);
                })
                .catch((error: any) => console.error('Error loading MeaningExplanations:', error));
        } else {
            setMeaningExplanations([]);
        }
    };

    const [meaningExplanations, setMeaningExplanations] = useState<MeaningExplanation[]>([]);
    useEffect(refreshMeaningExplanationsTrigger, [selectedMeaning]);

    useEffect(() => {
        EntityMapper.toExplanationDto(selectedExplanation ?? undefined).then(dto => setSelectedExplanationDto(dto))
            .catch(error => console.error('Error mapping Explanation to DTO:', error));
    }, [selectedExplanation]);

    useEffect(() => {
        EntityMapper.toMeaningDto(selectedMeaning ?? undefined).then(dto => setSelectedMeaningDto(dto))
            .catch(error => console.error('Error mapping Meaning to DTO:', error));
    }, [selectedMeaning]);

    useEffect(() => {
        EntityMapper.toMeaningExplanationDto(selectedMeaningExplanation ?? undefined).then(dto => setSelectedMeaningExplanationDto(dto))
            .catch(error => console.error('Error mapping MeaningExplanation to DTO:', error));
    }, [selectedMeaningExplanation]);

    // Auto-set meaningId when selectedMeaning changes
    useEffect(() => {
        if (selectedMeaning?.id) {
            setSelectedMeaningExplanationDto({
                meaningId: selectedMeaning.id,
                explanationId: undefined
            });
        } else {
            setSelectedMeaningExplanationDto(null);
        }
    }, [selectedMeaning]);

    const deleteExplanationRenderer = ({item}: {item: Explanation}) => {
        const handleDelete = async () => {
            if (item.id) {
                try {
                    await ExplanationEndpoint.delete(item.id);
                    refreshExplanationTrigger();
                    if (selectedExplanation?.id === item.id) {
                        setSelectedExplanation(null);
                    }
                    setExplanationTrigger(!explanationTrigger);
                    refreshMeaningTrigger();
                } catch (error) {
                    console.error('Error deleting Explanation:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red',
                    color: 'white',
                    border: 'none',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };

    const deleteMeaningRenderer = ({item}: {item: Meaning}) => {
        const handleDelete = async () => {
            if (item.id) {
                try {
                    await MeaningEndpoint.delete(item.id);
                    refreshMeaningTrigger();
                    if (selectedMeaning?.id === item.id) {
                        setSelectedMeaning(null);
                    }
                } catch (error) {
                    console.error('Error deleting Meaning:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red',
                    color: 'white',
                    border: 'none',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };

    const deleteMeaningExplanationRenderer = ({item}: {item: MeaningExplanation}) => {
        const handleDelete = async () => {
            if (item.id?.meaningId && item.id?.explanationId) {
                try {
                    await MeaningExplanationEndpoint.delete(item.id.meaningId, item.id.explanationId);
                    // Reload the filtered list
                    refreshMeaningExplanationsTrigger();
                    if (selectedMeaningExplanation?.id?.meaningId === item.id?.meaningId &&
                        selectedMeaningExplanation?.id?.explanationId === item.id?.explanationId) {
                        setSelectedMeaningExplanation(null);
                    }
                    setExplanationGroupTrigger(!explanationGroupTrigger);
                } catch (error) {
                    console.error('Error deleting MeaningExplanation:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red',
                    color: 'white',
                    border: 'none',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };

    return (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 2fr', gridGap: '20px' }}>
            <div>
                <h3>Giải nghĩa</h3>
                <ComboBox
                    label="Tìm giải nghĩa"
                    items={explanations || []}
                    itemValuePath='id'
                    itemLabelPath='description'
                    renderer={(item) => (
                        <span>{item.item.id + ' - ' + item.item.description}</span>
                    )}
                    onValueChanged={(e) => {
                        const raw = e.detail.value;
                        const id = (raw == null || raw === '') ? undefined : Number(raw);
                        if (id == null || isNaN(id)) {
                            setSelectedExplanation(null);
                        } else {
                            ExplanationService.findById(id)
                                .then(exp => setSelectedExplanation(exp))
                                .catch(err => console.error('Error fetching explanation by id:', err));
                        }
                    }}
                />
                <AutoGrid
                    service={ExplanationService}
                    items={explanations}
                    model={ExplanationModel}
                    selectedItems={[selectedExplanation]}
                    onActiveItemChanged={i => setSelectedExplanation(i.detail.value)}
                    customColumns={[
                        <GridColumn key="del-expl-grid" header="Xóa" renderer={deleteExplanationRenderer} />
                    ]}
                />
                <AutoForm
                    service={ExplanationEndpoint}
                    model={ExplanationDtoModel}
                    item={selectedExplanationDto}
                    onSubmitSuccess={() => {
                        setSelectedExplanation(null);
                        refreshExplanationTrigger();
                        setExplanationTrigger(!explanationTrigger);
                    }}
                    onSubmitError={(error: any) => window.alert('Lỗi lưu giải nghĩa: ' + error.error.message)}
                />
            </div>
            <div>
                <h3>Ý nghĩa</h3>
                <ComboBox
                    label="Tìm ý nghĩa"
                    items={meanings || []}
                    itemValuePath='id'
                    itemLabelPath='explanationsString'
                    renderer={(item) => (
                        <span>{item.item.id + ' - ' + item.item.explanationsString}</span>
                    )}
                    onValueChanged={(e) => {
                        const raw = e.detail.value;
                        const id = (raw == null || raw === '') ? undefined : Number(raw);
                        if (id == null || isNaN(id)) {
                            setSelectedMeaning(null);
                        } else {
                            MeaningService.findById(id)
                                .then(meaning => setSelectedMeaning(meaning))
                                .catch(err => console.error('Error fetching meaning by id:', err));
                        }
                    }}
                />
                <AutoGrid
                    service={MeaningService}
                    items={meanings}
                    model={MeaningModel}
                    selectedItems={[selectedMeaning]}
                    onActiveItemChanged={i => setSelectedMeaning(i.detail.value)}
                    columnOptions={{
                        origin: {
                            header: 'Nguồn gốc',
                            path: 'origin.explanationsString',
                        },
                        explanationsString: {
                            header: 'Nhóm giải nghĩa',
                            filterable: false,
                            sortable: false,
                        }
                    }}
                    customColumns={[
                        <GridColumn key="del-meaning-grid" header="Xóa" renderer={deleteMeaningRenderer} />
                    ]}
                    hiddenColumns={['origin']}
                />
                <AutoForm
                    service={MeaningEndpoint}
                    model={MeaningDtoModel}
                    item={selectedMeaningDto}
                    onSubmitSuccess={() => {
                        setSelectedMeaning(null);
                        refreshMeaningTrigger();
                    }}
                    onSubmitError={(error: any) => window.alert('Lỗi lưu ý nghĩa: ' + error.error.message)}
                    hiddenFields={['explanationsString', 'origin']}
                    fieldOptions={{
                        originId: {
                            label: 'Ý nghĩa nguồn gốc',
                            renderer: ({field} : any) => (
                                <ComboBox
                                    label='Ý nghĩa nguồn gốc'
                                    itemLabelPath='explanationsString'
                                    itemValuePath='id'
                                    items={meanings || []}
                                    {...field}
                                    renderer={(item : any) =>
                                        <span>{item.item.id + ' - ' + item.item.explanationsString}</span>}
                                />
                            )
                        }
                    }}
                />
            </div>
            <div>
                <h3>Nhóm giải nghĩa</h3>
                {selectedMeaning ? (
                    <>
                        <p style={{ fontSize: '14px', color: '#666', marginBottom: '10px' }}>
                            Ý nghĩa đã chọn: {selectedMeaning.id} - {selectedMeaning.explanationsString}
                        </p>
                <AutoGrid
                    service={MeaningExplanationService}
                            model={MeaningExplanationModel}
                            items={meaningExplanations}
                            selectedItems={[selectedMeaningExplanation]}
                            onActiveItemChanged={i => setSelectedMeaningExplanation(i.detail.value)}
                            columnOptions={{
                                id: { path: 'id.explanationId' },
                                meaning: { hidden: true },
                                explanation: { header: 'Giải nghĩa', path: 'explanation.description' }
                            }}
                            customColumns={[
                                <GridColumn
                                    key="del-mexpl-grid"
                                    header="Xóa"
                                    renderer={deleteMeaningExplanationRenderer}
                                />
                            ]}
                        />
                        <AutoForm
                            service={{
                                ...MeaningExplanationEndpoint,
                                delete: async (item: MeaningExplanationDto) => {
                                    if (item.meaningId && item.explanationId) {
                                        await MeaningExplanationEndpoint.delete(item.meaningId, item.explanationId);
                                    }
                                }
                            } as any}
                            model={MeaningExplanationDtoModel}
                            item={selectedMeaningExplanationDto}
                            onSubmitSuccess={() => {
                                setSelectedMeaningExplanation(null);
                                // Reload the filtered list
                                refreshMeaningExplanationsTrigger();
                                refreshMeaningTrigger();
                                setExplanationGroupTrigger(!explanationGroupTrigger);
                            }}
                            onSubmitError={(error: any) => window.alert('Lỗi lưu nhóm giải nghĩa: ' + error.error.message)}
                            visibleFields={['explanationId']}
                            fieldOptions={{
                                explanationId: {
                                    label: 'Giải nghĩa',
                                    renderer: ({field} : any) => (
                                        <ComboBox
                                            label='Giải nghĩa'
                                            itemLabelPath='description'
                                            itemValuePath='id'
                                            items={explanations || []}
                                            {...field}
                                            renderer={(item : any) =>
                                                <span>{item.item.id + ' - ' + item.item.description}</span>
                                            }
                                        />
                                    )
                                }
                            }}
                        />
                    </>
                ) : (
                    <p style={{ fontSize: '14px', color: '#999', fontStyle: 'italic' }}>
                        Vui lòng chọn một ý nghĩa để quản lý nhóm giải nghĩa
                    </p>
                )}
            </div>
        </div>
    );
};

const EntityTabContent = () => {
    const [selectedEntity, setSelectedEntity] = useState<EntityX | undefined | null>(null);
    const [selectedEntityDto, setSelectedEntityDto] = useState<EntityDto | undefined | null>(null);
    const [selectedComposition, setSelectedComposition] = useState<EntityComposition | undefined | null>(null);
    const [selectedCompositionDto, setSelectedCompositionDto] = useState<EntityCompositionDto | undefined | null>(null);
    const [selectedEvolution, setSelectedEvolution] = useState<EntityEvolution | undefined | null>(null);
    const [selectedEvolutionDto, setSelectedEvolutionDto] = useState<EntityEvolutionDto | undefined | null>(null);

    const [entityDtos, setEntityDtos] = useState<EntityDto[]>([]);
    const [compositions, setCompositions] = useState<EntityComposition[]>([]);
    const [evolutions, setEvolutions] = useState<EntityEvolution[]>([]);
    const [structures, setStructures] = useState<StructureDto[]>([]);
    const [meanings, setMeanings] = useState<Meaning[]>([]);
    const [meaningsWithSuggests, setMeaningsWithSuggests] = useState<Meaning[]>([]);
    const [languages, setLanguages] = useState<Language[]>([]);
    const [pronunciations, setPronunciations] = useState<Pronunciation[]>([]);
    const [pronunciationDtos, setPronunciationDtos] = useState<PronunciationDto[]>([]);
    const [evolutionDescriptions, setEvolutionDescriptions] = useState<EvolutionDescription[]>([]);
    const refreshEntityTrigger = () => {
        EntityService.findAll()
            .then(data => data?.filter(entity => entity !== undefined))
            .then(data => EntityMapper.toEntityDtoList(data))
            .then(promises => Promise.all(promises || []))
            .then(dtos => dtos.filter(dto => dto !== undefined))
            .then(dtos => {
                const checkedDtos = dtos as EntityDto[];
                setEntityDtos(checkedDtos);
            });
    };

    const compositionService = useMemo(() => ({
        ...EntityCompositionEndpoint,
        list: async () => compositions
    }), [compositions]);

    const evolutionService = useMemo(() => ({
        ...EntityEvolutionEndpoint,
        list: async () => evolutions
    }), [evolutions]);

    useEffect(() => {
        EntityMapper.toEntityDto(selectedEntity ?? undefined).then(dto => setSelectedEntityDto(dto))
    }, [selectedEntity]);

    useEffect(refreshEntityTrigger, []);

    // Map selected composition to DTO
    useEffect(() => {
        EntityMapper.toEntityCompositionDto(selectedComposition ?? undefined).then(dto => setSelectedCompositionDto(dto))
            .catch((error: any) => console.error('Error mapping EntityComposition to DTO:', error));
    }, [selectedComposition]);

    // Map selected evolution to DTO
    useEffect(() => {
        EntityMapper.toEntityEvolutionDto(selectedEvolution ?? undefined).then(dto => setSelectedEvolutionDto(dto))
            .catch((error: any) => console.error('Error mapping EntityEvolution to DTO:', error));
    }, [selectedEvolution]);

    const refreshCompositionTrigger = () => {
        if (!selectedEntity?.id) {
            setCompositions([]);
            return;
        }
        EntityCompositionEndpoint.findByParentEntityId(selectedEntity.id)
            .then(async (dtos: any) => {
                EntityMapper.toEntityCompositionList(dtos)
                    .then(data => data?.filter(c => c !== undefined))
                    .then(data => setCompositions(data as EntityComposition[]));
            })
            .catch((error: any) => console.error('Error reloading EntityCompositions:', error));
    };

    const refreshEvolutionTrigger = () => {
        if (!selectedEntity?.id) {
            setEvolutions([]);
            return;
        }
        EntityEvolutionEndpoint.findByFromEntityId(selectedEntity.id)
            .then(async (dtos: any) => {
                EntityMapper.toEntityEvolutionList(dtos)
                    .then(data => data?.filter(e => e !== undefined))
                    .then(data => setEvolutions(data as EntityEvolution[]));
            })
            .catch((error: any) => console.error('Error reloading EntityEvolutions:', error));
    };

    // Load compositions when selectedEntity changes
    useEffect(() => {
        if (selectedEntity?.id) {
            refreshCompositionTrigger();
        } else {
            setCompositions([]);
        }
    }, [selectedEntity]);

    // Load evolutions when selectedEntity changes
    useEffect(() => {
        if (selectedEntity?.id) {
            refreshEvolutionTrigger();
        } else {
            setEvolutions([]);
        }
    }, [selectedEntity]);

    useEffect(() => {
        StructureEndpoint.findAll()
            .then(structures => structures?.filter(structure => structure !== undefined))
            .then(structures => setStructures(structures as StructureDto[]))
            .catch(error => console.error('Error fetching structures:', error));
    }, []);

    useEffect(() => {
        LanguageService.findAll().then(languages => {
            const tempLanguages: Language[] = [];
            languages?.forEach(language => {
                if (language) tempLanguages.push(language);
            });
            setLanguages(tempLanguages);
        });
    }, []);

    useEffect(() => {
        PronunciationService.findAll().then(pronunciations => {
            const tempPronunciations: Pronunciation[] = [];
            pronunciations?.forEach(pronunciation => {
                if (pronunciation) tempPronunciations.push(pronunciation);
            });
            setPronunciations(tempPronunciations);
        });
    }, []);

    useEffect(() => {
        EntityMapper.toPronunciationDtoList(pronunciations)
            .then(dtos => dtos?.filter(dto => dto !== undefined))
            .then(dtos => dtos as PronunciationDto[])
            .then(dtos => setPronunciationDtos(dtos))
            .catch(error => console.error('Error mapping Pronunciations to DTOs:', error));
    }, [pronunciations]);

    useEffect(() => {
        MeaningService.findAll().then(meanings => {
            const tempMeanings: Meaning[] = [];
            meanings?.forEach(meaning => {
                if (meaning) tempMeanings.push(meaning);
            });
            setMeanings(tempMeanings);
        });
    }, []);

    useEffect(() => {
        EvolutionDescriptionService.findAll().then(descriptions => {
            const tempDescriptions: EvolutionDescription[] = [];
            descriptions?.forEach(description => {
                if (description) tempDescriptions.push(description);
            });
            setEvolutionDescriptions(tempDescriptions);
        });
    }, []);

    // Auto-set parentEntityId when selectedEntity changes
    useEffect(() => {
        if (selectedEntity?.id) {
            setSelectedCompositionDto({
                parentEntityId: selectedEntity.id,
                childEntityId: undefined,
                childEntity: undefined,
                position: undefined
            });
        } else {
            setSelectedCompositionDto(null);
        }
    }, [selectedEntity]);

    // Auto-set fromEntityId when selectedEntity changes
    useEffect(() => {
        if (selectedEntity?.id) {
            setSelectedEvolutionDto({
                fromEntityId: selectedEntity.id,
                toEntityId: undefined,
                fromEntity: undefined,
                description: undefined
            });
        } else {
            setSelectedEvolutionDto(null);
        }
    }, [selectedEntity]);

    const deleteEntityRenderer = ({item}: {item: EntityDto}) => {
        const handleDelete = async () => {
            if (item.id) {
                try {
                    await EntityEndpoint.delete(item.id);
                    refreshEntityTrigger();
                    if (selectedEntity?.id === item.id) {
                        setSelectedEntity(null);
                    }
                } catch (error) {
                    console.error('Error deleting Entity:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red', color: 'white', border: 'none',
                    padding: '5px 10px', borderRadius: '4px', cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };

    const deleteCompositionRenderer = ({item}: {item: EntityComposition}) => {
        const handleDelete = async () => {
            if (item.id?.parentEntityId && item.id?.childEntityId !== undefined && item.id?.position !== undefined) {
                try {
                    await EntityCompositionEndpoint.deleteByIds(item.id.parentEntityId, item.id.childEntityId, Number(item.id.position));
                    refreshCompositionTrigger();
                    if (selectedComposition?.id?.parentEntityId === item.id?.parentEntityId &&
                        selectedComposition?.id?.childEntityId === item.id?.childEntityId &&
                        selectedComposition?.id?.position === item.id?.position) {
                        setSelectedComposition(null);
                    }
                } catch (error) {
                    console.error('Error deleting EntityComposition:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red', color: 'white', border: 'none',
                    padding: '5px 10px', borderRadius: '4px', cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };

    const deleteEvolutionRenderer = ({item}: {item: EntityEvolution}) => {
        const handleDelete = async () => {
            if (item.id?.fromEntityId && item.id?.toEntityId) {
                try {
                    await EntityEvolutionEndpoint.deleteByEachId(item.id.fromEntityId, item.id.toEntityId, item.id.descriptionId);
                    refreshEvolutionTrigger();
                    if (selectedEvolution?.id?.fromEntityId === item.id?.fromEntityId &&
                        selectedEvolution?.id?.toEntityId === item.id?.toEntityId &&
                        selectedEvolution?.id?.descriptionId === item.id?.descriptionId) {
                        setSelectedEvolution(null);
                    }
                } catch (error) {
                    console.error('Error deleting EntityEvolution:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red', color: 'white', border: 'none',
                    padding: '5px 10px', borderRadius: '4px', cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };

    const handleUpdateSelectedEntity = async (id: number) => {
        EntityService.findById(id)
            .then(ent => setSelectedEntity(ent))
            .catch(err => console.error('Error fetching entity by id:', err));
    };

    const entityGridService = useMemo(() => ({
        list: async () => entityDtos,
    }), [entityDtos]);

    return (
        <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr 1fr', gridGap: '20px' }}>
            <div>
                <h3>Thực thể</h3>
                <ComboBox
                    label="Tìm thực thể"
                    items={entityDtos || []}
                    itemValuePath='id'
                    itemLabelPath='qnguString'
                    renderer={(item) => (
                        <span>{item.item.id + ' - ' + item.item.hnomString + ' ' + item.item.qnguString + ' ' + item.item.explanationsString}</span>
                    )}
                    onValueChanged={(e) => {
                        const raw = e.detail.value;
                        const id = (raw == null || raw === '') ? undefined : Number(raw);
                        if (id == null || isNaN(id)) {
                            setSelectedEntity(null);
                        } else {
                            handleUpdateSelectedEntity(id);
                        }
                    }}
                />
                <AutoGrid
                    service={entityGridService}
                    items={entityDtos}
                    model={EntityDtoModel as any}
                    selectedItems={[selectedEntityDto]}
                    onActiveItemChanged={i => handleUpdateSelectedEntity(i.detail.value?.id ?? 0)}
                    columnOptions={{
                        id: { filterable: false },
                        structureString: { header: 'Cấu tạo' },
                        pronunciationString: { header: 'Phát âm' },
                        languageString: { header: 'Ngôn ngữ' }
                    }}
                    customColumns={[
                        <GridColumn key="del-entity-grid" header="Xóa" renderer={deleteEntityRenderer} />
                    ]}
                    hiddenColumns={['hnomString', 'qnguString', 'explanationsString', 'pronunciationString', 'characterString', 'structureId']}
                />
                <AutoForm
                    service={EntityEndpoint}
                    model={EntityDtoModel as any}
                    item={selectedEntityDto}
                    onSubmitSuccess={() => {
                        setSelectedEntity(null);
                        refreshEntityTrigger();
                    }}
                    onSubmitError={(error: any) => window.alert('Lỗi lưu thực thể: ' + error.error.message)}
                    hiddenFields={['hnomString', 'qnguString', 'explanationsString', 'structureString', 'pronunciationString', 'languageString']}
                    fieldOptions={{
                        structureId: {
                            renderer: ({field} : any) => (
                                <ComboBox
                                    label='Cấu tạo' items={structures}
                                    renderer={(item : any) => (<span>{item.item.id + ' - ' + (item.item.characterWithPronunciationsString || '[Không có ký tự]')}</span>)}
                                    itemValuePath='id' itemLabelPath='characterWithPronunciationsString'
                                    {...field}
                                />
                            )
                        },
                        languageId: {
                            renderer: ({field} : any) => (
                                <ComboBox
                                    label='Ngôn ngữ' items={languages}
                                    renderer={(item : any) => (<span>{item.item.id + ' - ' + item.item.abbreviation}</span>)}
                                    itemValuePath='id' itemLabelPath='abbreviation'
                                    {...field}
                                />
                            )
                        },
                        pronunciationId: {
                            renderer: ({field} : any) => (
                                <ComboBox
                                    label='Phát âm' items={pronunciationDtos}
                                    renderer={(item : any) => (<span>{item.item.id + ' - ' + item.item.characterWithPronunciationsString}</span>)}
                                    itemValuePath='id' itemLabelPath='characterWithPronunciationsString'
                                    {...field}
                                    onValueChanged={(e) => {
                                        MeaningService.findByPronunciationId(Number(e.detail.value))
                                            .then(data => data?.filter(meaning => meaning !== undefined))
                                            .then(data => {
                                                if (data) {
                                                    let tempMeanings = [...data, ...meanings];
                                                    setMeaningsWithSuggests(tempMeanings);
                                                }
                                            })
                                            .catch(e => console.error('Error fetching meanings for pronunciation:', e));
                                    }}
                                />
                            )
                        },
                        meaningId: {
                            renderer: ({field} : any) => (
                                <ComboBox
                                    label='Ý nghĩa' items={meaningsWithSuggests}
                                    renderer={(item : any) => (<span>{item.item.id + ' - ' + item.item.explanationsString}</span>)}
                                    itemValuePath='id' itemLabelPath='explanationsString'
                                    {...field}
                                />
                            )
                        }
                    }}
                />
            </div>
            <div>
                <h3>Cấu tạo thực thể</h3>
                {(selectedEntity && selectedEntity.compound) ? (
                    <>
                        <p style={{ fontSize: '14px', color: '#666', marginBottom: '10px' }}>Thực thể đã chọn: {selectedEntity.id}</p>
                        <AutoGrid
                            service={compositionService as any}
                            model={EntityCompositionModel as any}
                            items={compositions}
                            selectedItems={[selectedComposition]}
                            onActiveItemChanged={i => setSelectedComposition(i.detail.value)}
                            columnOptions={{
                                id: { hidden: true },
                                parentEntity: { hidden: true },
                                childEntity: { header: 'Thực thể con', path: 'childEntity.id' }
                            }}
                            customColumns={[
                                <GridColumn key="del-comp-ent-grid" header="Xóa" renderer={deleteCompositionRenderer} />
                            ]}
                        />
                        <AutoForm
                            service={{
                                ...EntityCompositionEndpoint,
                                save: async (item: EntityCompositionDto) => {
                                    if (!item) return undefined;
                                    return await EntityCompositionEndpoint.saveByIds(selectedEntity?.id, item.childEntityId, item.position);
                                },
                                delete: async (item: EntityCompositionDto) => {
                                    if (item.parentEntityId && item.childEntityId && item.position) {
                                        await EntityCompositionEndpoint.deleteByIds(item.parentEntityId, item.childEntityId, item.position);
                                    }
                                }
                            } as any}
                            model={EntityCompositionDtoModel as any}
                            item={selectedCompositionDto}
                            onSubmitSuccess={() => {
                                setSelectedComposition(null);
                                refreshCompositionTrigger();
                            }}
                            onSubmitError={(error: any) => window.alert('Lỗi lưu cấu tạo: ' + error.error.message)}
                            visibleFields={['childEntityId', 'order', 'position']}
                            fieldOptions={{
                                childEntityId: {
                                    label: 'Thực thể con',
                                    renderer: ({field} : any) => (
                                        <ComboBox
                                            label='Thực thể con' itemLabelPath='qnguString' itemValuePath='id'
                                            items={entityDtos || []}
                                            {...field}
                                            renderer={(item : any) =>
                                                <span>{item.item.id + ' - ' + item.item.hnomString + ' ' + item.item.qnguString + ' ' + item.item.explanationsString}</span>}
                                        />
                                    )
                                },
                                position: { label: 'Vị trí' }
                            }}
                        />
                    </>
                ) : (
                    <p style={{ fontSize: '14px', color: '#999', fontStyle: 'italic' }}>Vui lòng chọn một thực thể phức để quản lý cấu tạo</p>
                )}
            </div>
            <div>
                <h3>Diễn biến thực thể</h3>
                {selectedEntity ? (
                    <>
                        <p style={{ fontSize: '14px', color: '#666', marginBottom: '10px' }}>Thực thể đã chọn: {selectedEntity.id}</p>
                        <AutoGrid
                            service={evolutionService as any}
                            model={EntityEvolutionModel as any}
                            items={evolutions}
                            selectedItems={[selectedEvolution]}
                            onActiveItemChanged={i => setSelectedEvolution(i.detail.value)}
                            columnOptions={{
                                id: { hidden: true },
                                fromEntity: { hidden: true },
                                toEntity: { header: 'Thực thể đến', path: 'toEntity.pronunciationString' },
                                evolutionDescription: { header: 'Mô tả', path: 'evolutionDescription.description' }
                            }}
                            customColumns={[
                                <GridColumn key="del-evol-ent-grid" header="Xóa" renderer={deleteEvolutionRenderer} />
                            ]}
                        />
                        <AutoForm
                            service={{
                                ...EntityEvolutionEndpoint,
                                save: async (item: EntityEvolutionDto) => {
                                    return await EntityEvolutionEndpoint.saveByIds(selectedEntity?.id, item.toEntityId, item.descriptionId);
                                },
                                delete: async (item: EntityEvolutionDto) => {
                                    if (item.fromEntityId && item.toEntityId && item.descriptionId) {
                                        await EntityEvolutionEndpoint.deleteByEachId(item.fromEntityId, item.toEntityId, item.descriptionId);
                                    }
                                }
                            } as any}
                            model={EntityEvolutionDtoModel as any}
                            item={selectedEvolutionDto}
                            onSubmitSuccess={() => {
                                setSelectedEvolution(null);
                                refreshEvolutionTrigger();
                            }}
                            onSubmitError={(error: any) => window.alert('Lỗi lưu diễn biến: ' + error.error.message)}
                            visibleFields={['toEntityId', 'descriptionId']}
                            fieldOptions={{
                                toEntityId: {
                                    label: 'Đến thực thể',
                                    renderer: ({field} : any) => (
                                        <ComboBox
                                            label='Đến thực thể' itemLabelPath='qnguString' itemValuePath='id'
                                            items={entityDtos || []}
                                            {...field}
                                            renderer={(item : any) =>
                                                <span>{item.item.id + ' - ' + item.item.hnomString + ' ' + item.item.qnguString + ' ' + item.item.explanationsString}</span>}
                                        />
                                    )
                                },
                                descriptionId: {
                                    label: 'Mô tả',
                                    renderer: ({field} : any) => (
                                        <ComboBox
                                            label='Mô tả' itemLabelPath='description' itemValuePath='id'
                                            items={evolutionDescriptions || []}
                                            {...field}
                                            renderer={(item : any) =>
                                                <span>{item.item.id + ' - ' + item.item.description}</span>
                                            }
                                        />
                                    )
                                }
                            }}
                        />
                    </>
                ) : (
                    <p style={{ fontSize: '14px', color: '#999', fontStyle: 'italic' }}>Vui lòng chọn một thực thể để quản lý diễn biến</p>
                )}
            </div>
        </div>
    );
};

const ExampleTabContent = () => {
    const [selectedExample, setSelectedExample] = useState<Example | undefined | null>(null);
    const [selectedExampleDto, setSelectedExampleDto] = useState<ExampleDto | undefined | null>(null);
    const [selectedExampleWord, setSelectedExampleWord] = useState<ExampleWord | undefined | null>(null);
    const [selectedExampleWordDto, setSelectedExampleWordDto] = useState<ExampleWordDto | undefined | null>(null);
    const [examples, setExamples] = useState<Example[]>([]);
    const [exampleWordDtos, setExampleWordDtos] = useState<ExampleWordDto[]>([]);
    const [sources, setSources] = useState<Source[]>([]);
    const [entities, setEntities] = useState<EntityDto[]>([]);
    const refreshExampleGridTrigger = () => {
        ExampleService.findAll()
            .then(data => data?.filter(example => example !== undefined))
            .then(data => setExamples(data || []))
            .catch(error => console.error('Error fetching examples:', error));
    };
    const refreshExampleWordGridTrigger = () => {
        if (selectedExample?.id) {
            ExampleWordEndpoint.findByExampleId(selectedExample.id)
                .then(data => data?.filter(exampleWord => exampleWord !== undefined))
                .then(data => setExampleWordDtos(data as ExampleWordDto[]))
                .catch(error => console.error('Error loading ExampleWords:', error));
        } else {
            setExampleWordDtos([]);
        }
    };

    useEffect(() => {
        EntityMapper.toExampleDto(selectedExample ?? undefined).then(dto => setSelectedExampleDto(dto))
            .catch((error: any) => console.error('Error mapping Example to ExampleDto:', error));
        setSelectedExampleWord(null);
    }, [selectedExample]);

    useEffect(() => {
        EntityMapper.toExampleWordDto(selectedExampleWord ?? undefined).then(dto => setSelectedExampleWordDto(dto))
            .catch((error: any) => console.error('Error mapping ExampleWord to ExampleWordDto:', error));
    }, [selectedExampleWord]);

    useEffect(() => {
        refreshExampleGridTrigger();
        refreshExampleWordGridTrigger();
    }, [selectedExample]);

    useEffect(() => {
        SourceService.findAll().then(sources => sources?.filter(source => source !== undefined))
            .then(sources => setSources(sources as Source[]))
            .catch(error => console.error('Error fetching sources:', error));
    }, []);

    useEffect(() => {
        EntityEndpoint.findAll().then(entities => entities?.filter(entity => entity !== undefined))
            .then(entities => setEntities(entities as EntityDto[]))
            .catch(error => console.error('Error fetching entities:', error));
    }, []);

    const deleteExampleRenderer = ({item}: {item: ExampleDto})  => {
            const handleDelete = async () => {
                if (item.id) {
                    try {
                        await ExampleEndpoint.delete(item.id);
                        refreshExampleGridTrigger();
                        refreshExampleWordGridTrigger();
                        if (selectedExample?.id === item.id) {
                            setSelectedExample(null);
                        }
                    } catch (error) {
                        console.error('Error deleting Example:', error);
                    }
                }
            };

            return (
                <button
                    onClick={handleDelete}
                    style={{
                        background: 'red', color: 'white', border: 'none',
                        padding: '5px 10px', borderRadius: '4px', cursor: 'pointer',
                    }}
                >
                    Xóa
                </button>
            );
        };
    const deleteExampleWordRenderer = ({item}: { item: ExampleWordDto }) => {
        const handleDelete = async () => {
            if (selectedExampleDto?.id && item.entityId && item.position) {
                try {
                    await ExampleWordEndpoint.deleteByEachId(selectedExampleDto?.id, item.entityId, item.position);
                    refreshExampleGridTrigger();
                    refreshExampleWordGridTrigger();
                    if (selectedExampleDto?.id === item.exampleId &&
                        selectedExampleWord?.exampleWordId?.entityId === item.entityId &&
                        selectedExampleWord?.exampleWordId?.position === item.position) {
                        setSelectedExampleWord(null);
                    }
                } catch (error) {
                    console.error('Error deleting ExampleWord:', error);
                }
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={{
                    background: 'red', color: 'white', border: 'none',
                    padding: '5px 10px', borderRadius: '4px', cursor: 'pointer',
                }}
            >
                Xóa
            </button>
        );
    };
    const exampleWordDtoService = useMemo(() => ({
        async list(request: any, token?: any) {
            const exampleWords = await ExampleWordService.list(request, token);
            return EntityMapper.toExampleWordDtoList(exampleWords).then(data => data?.filter(ew => ew !== undefined))
                .then(data => data as ExampleWordDto[]);
        },
        async save(item: ExampleWordDto | undefined) {
            if (!item) return undefined;
            const exampleWord = await EntityMapper.toExampleWord(item);
            const saved = await ExampleWordService.save(exampleWord);
            return await EntityMapper.toExampleWordDto(saved);
        }
    }), []);


    return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gridGap: '20px' }}>
            <div>
                <AutoGrid
                    service={ExampleService} model={ExampleModel} items={examples}
                    selectedItems={[selectedExample]} onActiveItemChanged={(i) => setSelectedExample(i.detail.value)}
                    customColumns={[
                        <GridColumn key="del-example" header="Xóa" renderer={deleteExampleRenderer} />,
                        <GridColumn key="nom-string" header='Nôm' renderer={({item} : any) => <HnomStringByExampleId exampleId={item.id}/>} />
                    ]}
                    columnOptions={{ 
                        source: { header: 'Nguồn', path: 'source.nameQngu' },
                        page: { header: 'Trang'}
                    }}
                />
                <AutoForm
                    service={ExampleEndpoint} model={ExampleDtoModel} item={selectedExampleDto || undefined}
                    onSubmitSuccess={() => { setSelectedExample(null); refreshExampleGridTrigger(); }}
                    onSubmitError={(error: any) => window.alert('Lỗi lưu ví dụ: ' + error.error.message)}
                    fieldOptions={{
                        sourceId: {
                            label: 'Nguồn',
                            renderer: ({field} : any) => (
                                <ComboBox items={sources} itemValuePath='id' itemLabelPath='nameQngu' {...field} />
                            )
                        },
                        page: {
                            label: 'Trang',
                        },
                    }}
                    hiddenFields={['hnomString', 'qnguString', 'sourceNameQngu', 'sourceNameHnom', 'sourceDescription', 
                        'sourceAuthorHnom', 'sourceAuthorQngu', 'sourceWriterHnom', 'sourceWriterQngu', 'sourceStyleDescription']}
                />
            </div>
            <div>
                <AutoGrid
                    service={exampleWordDtoService as any} model={ExampleWordDtoModel}
                    items={exampleWordDtos} selectedItems={[selectedExampleWordDto]}
                    onActiveItemChanged={(i) => setSelectedExampleWordDto(i.detail.value)}
                    customColumns={[ <GridColumn key="del-eword" header='Xóa' renderer={deleteExampleWordRenderer} /> ]}
                    columnOptions={{ 
                        position: { header: 'Vị trí', filterable: false }, 
                        entity: { path: 'entity.hnomString', header: 'Thực thể' } 
                    }}
                    hiddenColumns={['exampleId', 'example', 'entityId',]}
                />
                <AutoForm
                    service={{
                        ...ExampleWordEndpoint,
                        save: async (item: ExampleWordDto): Promise<ExampleWordDto | undefined> => {
                            if (selectedExample?.id && item.entityId && item.position) {
                                return await ExampleWordEndpoint.save(selectedExample.id, item.entityId, item.position);
                            }
                            return undefined;
                        }
                    } as any}
                    model={ExampleWordDtoModel} item={selectedExampleWordDto || undefined}
                    onSubmitSuccess={() => { setSelectedExampleWord(null); refreshExampleWordGridTrigger(); refreshExampleGridTrigger(); }}
                    onSubmitError={(error: any) => window.alert('Lỗi lưu ví dụ-thực thể: ' + error.error.message)}
                    fieldOptions={{
                        entityId: {
                            label: 'Thực thể',
                            renderer: ({field} : any) => (
                                <ComboBox
                                    label='Thực thể' itemLabelPath='qnguString' itemValuePath='id'
                                    items={entities || []} {...field}
                                    renderer={(item: any) =>
                                        <span>{item.item.id + ' - ' + item.item.hnomString + ' ' + item.item.qnguString + ' ' + item.item.explanationsString}</span>}
                                />
                            )
                        },
                        position: { label: 'Vị trí', renderer: ({field} : any) => ( <TextField {...field} style={{ width: '100%' }} /> ) }
                    }}
                    hiddenFields={['entity', 'exampleId']}
                />
            </div>
        </div>
    );
};

const AdditionTabContent = () => {
    const [selectedImage, setSelectedImage] = useState<Image | undefined>(undefined);
    const [selectedMark, setSelectedMark] = useState<Mark | undefined>(undefined);
    const [selectedImageDto, setSelectedImageDto] = useState<ImageDto | undefined>(undefined);
    const [selectedMarkDto, setSelectedMarkDto] = useState<MarkDto | undefined>(undefined);
    const deleteButtonStyle = {
        background: 'red',
        color: 'white',
        border: 'none',
        padding: '5px 10px',
        borderRadius: '4px',
        cursor: 'pointer',
    };
    const isSameMarkId = (left?: Mark['id'], right?: Mark['id']) => {
        if (!left || !right) {
            return false;
        }

        return left.entityId === right.entityId && left.imageId === right.imageId;
    };
    const deleteImageRenderer = ({item}: {item: Image}) => {
        const handleDelete = async () => {
            if (!item.id) {
                return;
            }

            try {
                await ImageService.delete(item.id);
                refreshImagesTrigger();
                if (selectedImage?.id === item.id) {
                    setSelectedImage(undefined);
                }
            } catch (error) {
                console.error('Error deleting Image:', error);
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={deleteButtonStyle}
            >
                Xóa
            </button>
        );
    };
    const deleteMarkRenderer = ({item}: {item: Mark}) => {
        const handleDelete = async () => {
            if (!item.id) {
                return;
            }

            try {
                await MarkService.deleteById(item.id);
                refreshMarksTrigger();
                if (isSameMarkId(selectedMark?.id, item.id)) {
                    setSelectedMark(undefined);
                }
            } catch (error) {
                console.error('Error deleting Mark:', error);
            }
        };

        return (
            <button
                onClick={handleDelete}
                style={deleteButtonStyle}
            >
                Xóa
            </button>
        );
    };
    const [sources, setSources] = useState<Source[] | []>([]);
    useEffect(() => {
        SourceService.findAll().then(sources => sources?.filter(source => source !== undefined))
            .then(sources => setSources(sources || []))
            .catch(error => console.error('Error fetching sources:', error));
    }, []);
    const [images, setImages] = useState<Image[]>([]);
    const refreshImagesTrigger = () => {
        ImageService.findAll().then(data => data?.filter(image => image !== undefined))
            .then(data => {
                setImages(data || []);
                setSelectedMark(undefined);
            })
            .catch(error => console.error('Error fetching images' + error));
    };
    useEffect(() => {
        refreshImagesTrigger();
    }, []);
    const [marks, setMarks] = useState<Mark[]>([]);
    const refreshMarksTrigger = () => {
        MarkService.findByImageId(selectedImage?.id).then(data => data?.filter(mark => mark !== undefined))
        .then(marks => setMarks(marks || []))
    };
    useEffect(() => {
        refreshMarksTrigger();
    }, [selectedImage]);
    const [entities, setEntities] = useState<EntityDto[]>([]);
    useEffect(() => {
        EntityEndpoint.findAll().then(data => data?.filter(entity => entity !== undefined))
            .then(data => setEntities(data || []))
            .catch(error => console.error('Error fetching entities:', error));
    }, []);

    useEffect(() => {
        EntityMapper.toImageDto(selectedImage).then(setSelectedImageDto);
    }, [selectedImage]);

    useEffect(() => {
        EntityMapper.toMarkDto(selectedMark).then(data => setSelectedMarkDto({...data, imageId: selectedImage?.id}));
    }, [selectedMark, selectedImage]);

    // listen event
    document.addEventListener("selectXywh", (event) => {
        const { x, y, w, h } = (event as CustomEvent).detail;

        setSelectedMarkDto(prev => ({
            ...prev,
            x,
            y,
            width: w,
            height: h,
        }));
    });

    const selectSavedXywh = (input: [number, number, number, number]) => {
        document.dispatchEvent(
            new CustomEvent("selectSavedXywh", {
                detail: {
                x: input[0],
                y: input[1],
                w: input[2],
                h: input[3],
                },
            })
        );
    };

    return (
        <div className="flex flex-column gap-l">
            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px'}}>
                <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px'}}>
                    <div>
                        <h3>Hình ảnh</h3>
                        <AutoGrid
                            service={ImageService}
                            model={ImageModel}
                            items={images}
                            selectedItems={selectedImage ? [selectedImage] : []}
                            onActiveItemChanged={e => setSelectedImage(e.detail.value || undefined)}
                            columnOptions={{
                                source: {header: 'Nguồn', path: 'source.nameQngu'},
                                page: {header: 'Trang'},
                                link: {header: 'Liên kết'},
                            }}
                            customColumns={[
                                <GridColumn key="delete-image" header={'Xóa'} renderer={deleteImageRenderer} />
                            ]}
                        />
                        <AutoForm
                            service={{ ...ImageEndpoint, delete: async () => {} } as any}
                            model={ImageDtoModel}
                            item={selectedImageDto || undefined}
                            onSubmitSuccess={() => refreshImagesTrigger()}
                            fieldOptions={{
                                sourceId: {
                                    label: 'Nguồn',
                                    renderer: ({field} : any) => (
                                        <ComboBox
                                            label='Nguồn' items={sources} itemValuePath='id' itemLabelPath='nameQngu' {...field} />
                                    )},
                                page: {label: 'Trang'},
                                link: {label: 'Liên kết'},
                            }}
                            hiddenFields={['sourceNameHnom', 'sourceNameQngu', 'authorHnom', 'authorQngu', 'writerHnom', 'writerQngu']}
                        />
                    </div>
                    <div>
                        <h3>Đánh dấu (Mark)</h3>
                        <AutoGrid
                            service={MarkService}
                            model={MarkModel}
                            items={marks}
                            selectedItems={selectedMark ? [selectedMark] : []}
                            onActiveItemChanged={e => {
                                setSelectedMark(e.detail.value || undefined);
                                selectSavedXywh([
                                    e.detail.value?.x ?? 0, 
                                    e.detail.value?.y ?? 0, 
                                    e.detail.value?.width ?? 0, 
                                    e.detail.value?.height ?? 0
                                ])
                            }}
                            columnOptions={{
                                width: {header: 'Rộng'},
                                height: {header: 'Cao'},
                            }}
                            customColumns={[
                                <GridColumn key="delete-mark" header={'Xóa'} renderer={deleteMarkRenderer} />
                            ]}
                        />
                        <AutoForm
                            service={{ ...MarkEndpoint, delete: async () => {} } as any}
                            model={MarkDtoModel}
                            item={selectedMarkDto || undefined}
                            onSubmitSuccess={() => refreshMarksTrigger()}
                            fieldOptions={{
                                entityId: {renderer: ({field} : any) => (
                                        <ComboBox
                                            label={'Thực thể'}
                                            items={entities}
                                            itemValuePath={'id'}
                                            {...field}
                                            itemLabelPath={'qnguString'}
                                            renderer={(item) =>
                                                <span>{item.item.hnomString + ' ' + item.item.qnguString}</span>}
                                        />
                                    )},
                                width: {label: 'Rộng'},
                                height: {label: 'Cao'},
                            }}
                            hiddenFields={["image", "entityString", "imageId"]}
                        />
                    </div>
                </div>
                <div>
                    <h3>Công cụ tọa độ hình ảnh</h3>
                    <ImagePosUtil imgLink={selectedImage?.link || ""} />
                </div>
            </div>
        </div>
    );
};
