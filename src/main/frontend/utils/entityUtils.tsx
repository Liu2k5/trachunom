import {CSSProperties, useEffect, useState} from 'react';
import EntityX from "Frontend/generated/com/liu/trachunom/entity/entity/EntityX";
import {
    EntityMapper,
    EntityService,
    ExampleService,
    PronunciationEvolutionService,
    PronunciationService,
    SourceService,
    StructureService, StructureComponentService, MeaningService, EntityEvolutionService,
} from "Frontend/generated/endpoints";
import EntityEvolutionDto from "Frontend/generated/com/liu/trachunom/dto/EntityEvolutionDto";
import {
    getGridTemplateColumnsByStructureId, getStructureDtoByStructureId
} from "Frontend/generated/EntityDetailEndpoint";
import type StructureDto from "Frontend/generated/com/liu/trachunom/dto/StructureDto";
import StructureComponentDto from "Frontend/generated/com/liu/trachunom/dto/StructureComponentDto";
import * as StructureEndpoint from "Frontend/generated/StructureEndpoint";
import Pronunciation from "Frontend/generated/com/liu/trachunom/entity/pronunciation/Pronunciation";
import Meaning from "Frontend/generated/com/liu/trachunom/entity/meaning/Meaning";
import Source from "Frontend/generated/com/liu/trachunom/entity/evidence/Source";
import PronunciationEvolutionDto from "Frontend/generated/com/liu/trachunom/dto/PronunciationEvolutionDto";
import Structure from "Frontend/generated/com/liu/trachunom/entity/structure/Structure";
import StructureComponent from "Frontend/generated/com/liu/trachunom/entity/structure/StructureComponent";
import {findAdjustment, GlyphAdjustment} from "Frontend/utils/glyphAdjustment";
import EntityEvolution from "Frontend/generated/com/liu/trachunom/entity/entity/EntityEvolution";
import {inSupportedCjkRange} from "Frontend/utils/displayTroubleshooter";
import {normalizeIdsComponents} from "Frontend/utils/idsUtils";
import {findStructureMetrics} from "Frontend/utils/structureMetricsTable";
import {findCompositionMatches} from "Frontend/generated/CompositionEndpoint";

export {
    HnomQngu,
    HnomStringByExampleId,
    DrawEvolution,
    AnalyseStructure,
    DrawPronunciationEvolution,
    DrawMeaningEvolution,
    DrawEntityYear,
    DrawStructureInitialiser as DrawStructure,
    DrawStructure as DrawStructureNode,
    DrawStructureTree,
    ShowImage,
};

const HnomQngu = ({entityId, markedId}: {entityId: number | undefined, markedId: number}): JSX.Element => {
    const [entity, setEntity] = useState<EntityX | undefined>();
    const [hnomString, setHnomString] = useState<string>('');
    const [qnguString, setQnguString] = useState<string>('');

    useEffect(() => {
        if (!entityId) return;

        const loadData = async () => {
            const fetchedEntity = await EntityService.findById(entityId) ?? undefined;
            const fetchedHnom = await EntityService.getHnomStringById(entityId) ?? '';
            const fetchedQngu = await EntityService.getQnguStringById(entityId) ?? '';

            setEntity(fetchedEntity);
            setHnomString(fetchedHnom);
            setQnguString(fetchedQngu);
        };

        loadData();
    }, [entityId]);

    const content = (
        <div
            style={{
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: entity?.id === markedId
                    ? 'var(--lumo-primary-text-color)'
                    : (entity?.attested ? 'var(--lumo-body-text-color)' : 'var(--lumo-tertiary-text-color)'),
                position: 'relative',
                marginTop: '0.5em'
            }}
        >
            <div style={{ position: 'absolute', top: '-0.6em', left: 0, width: '100%', display: 'flex', justifyContent: 'center', pointerEvents: 'none', zIndex : 1 }}>
                <span style={{ fontSize: '0.6em', margin: '0px', lineHeight: '1em', transform: 'scale(0.5, 1)', transformOrigin: '50% 50%', whiteSpace: 'nowrap' }}>
                    {qnguString}
                </span>
            </div>
            <div style={{fontSize: '1em', margin: '0px', lineHeight: '1em', height: 'fit-content'}}>
                {entity?.compound ? (
                    <p
                        style={{
                            margin: '0',
                        }}
                    >
                        {hnomString}
                    </p>
                    ) :
                    (
                        <div
                            style={{
                                width: '1em',
                                height: '1em',
                                display: 'flex',
                                alignItems: 'stretch',
                                justifyContent: 'stretch',
                                padding: '0',
                                // position: 'absolute',
                                // backgroundColor: 'lightgray',
                            }}
                        >
                            <DrawStructureInitialiser structureId={Number.parseInt(entity?.structureId ?? 0 as unknown as string)}/>
                        </div>
                    )
                }
            </div>
        </div>
    );

    return entity?.attested ? (
        <div
        style={{
            width: 'max-content',
            // minWidth: '30px',
        }}
        >
            <a
                href={'/entity/' + entity.id}
                style={{textDecoration: 'none', color: 'inherit'}}
                title={entity.explanationsString}
            >
                {content}
            </a>
        </div>
    ) : (
        <div style={{color: 'var(--lumo-tertiary-text-color)'}}>
            {content}
        </div>
    );
};

// Component version that uses hooks
const HnomStringByExampleId = ({exampleId}: {exampleId: number | undefined}): JSX.Element => {
    const [exampleString, setExampleString] = useState<string>('');

    useEffect(() => {
        if (!exampleId) {
            setExampleString('');
            return;
        }

        const loadExample = async () => {
            const fetchedExample = await ExampleService.getHnomStringByExampleId(exampleId) ?? '';
            setExampleString(fetchedExample);
        }
        loadExample();
    }, [exampleId]);

    return <span>{exampleString}</span>;
};

function DrawEvolution ({entityId}: {entityId: number | undefined})  {
    const [evolutions, setEvolutions] = useState<EntityEvolution[]>([]);
    const [evolutionDtos, setEvolutionDtos] = useState<EntityEvolutionDto[] | undefined>(undefined);
    useEffect(() => {
        EntityEvolutionService.findByToEntityId(entityId ?? undefined)
            .then(data => data?.filter(evolution => evolution !== undefined))
            .then(data => setEvolutions(data ?? []));
    }, [entityId]);
    useEffect(() => {
        const promises = evolutions?.map(evolution => EntityMapper.toEntityEvolutionDto(evolution))
            .filter(dto => dto !== undefined)
            .flat();
        Promise.all(promises).then(dtos => dtos?.filter(dto => dto !== undefined))
            .then(filteredDtos => setEvolutionDtos(filteredDtos ?? []));
    }, [evolutions]);

    return (
        <div style={{
            display: 'flex',
            gap: '20px',
            overflowX: 'auto',
            paddingBottom: '10px',
        }}>
            {evolutionDtos?.map((evolution, index) =>
                evolution ? (
                    <EvolutionRow evolution={evolution} key={index}></EvolutionRow>
                ) : null
            )}
        </div>
    );
}

function EvolutionRow({evolution}: { evolution: EntityEvolutionDto | null | undefined }): JSX.Element {
    const recursiveValue = evolution?.fromEntity ? <DrawEvolution entityId={evolution.fromEntityId}/> : undefined;

    return (
        <div
            style={{
                minWidth: '100px',
                // textAlign: 'center',
                padding: '10px',
                borderRadius: '6px',
            }}
        >
            <p
                style={{
                    fontSize: '14px',
                    color: 'var(--lumo-primary-text-color)',
                    marginBottom: '20px',
                }}
            >
                {evolution?.description}
            </p>
            <div
                style={{
                    backgroundColor: 'var(--lumo-contrast-5pct)',
                    borderRadius: '6px',
                    padding: '4px',
                }}
            >
                <div
                    style={{
                        textDecoration: 'none',
                        color: 'inherit',
                    }}
                >
                    <div
                        style={{
                            fontSize: '2em'
                        }}
                    >
                        <HnomQngu entityId={evolution?.fromEntityId} markedId={0}/>
                    </div>
                    <p>{evolution?.fromEntity?.explanationsString}</p>
                </div>
            </div>
            <div
                style={{
                    fontSize: '16px',
                    color: 'var(--lumo-secondary-text-color)',
                }}
            >
                {recursiveValue}
            </div>
        </div>
    )
}

function AnalyseStructure({structureId}: {structureId : number | undefined }): JSX.Element {
    const [structure, setStructure] = useState<Structure | undefined>(undefined);
    const [structureComponents, setStructureComponents] = useState<StructureComponentDto[]>([]);
    const [gridTemplateColumns, setGridTemplateColumns] = useState<string>("");

    useEffect(() => {
        StructureService.findById(structureId)
            .then(data => setStructure(data ?? undefined))
    }, [structureId]);

    useEffect(() => {
        if (!structure?.id) {
            setStructureComponents([]);
            return;
        }

        // Fetch structure components
        StructureEndpoint.findStructureComponentsByStructureId(structure.id)
            .then((data: (StructureComponentDto | undefined)[] | undefined) => {
                const filtered = (data || []).filter((c): c is StructureComponentDto => c !== undefined);
                setStructureComponents(filtered);
            })
            .catch((error: any) => console.error('Error fetching structure components:', error));

        // Fetch grid template columns
        getGridTemplateColumnsByStructureId(structure.id)
            .then((data) => {
                setGridTemplateColumns(data != undefined ? data : "");
            })
            .catch((error) => console.error('Error fetching grid template:', error));
    }, [structure?.id]);

    if (!structure || structureComponents.length === 0) {
        return <div></div>;
    }

    let components: JSX.Element[] = [];
    structureComponents.forEach((component) => {
        if (component != undefined) {
            components.push(<StructureRow key={component?.structureComponentId} component={component}/>);
        }
    });

    return (
        <div style={{
            borderSpacing: "0px",
            display: "grid",
            gridTemplateColumns: gridTemplateColumns,
            gridGap: "1px",
        }}
             data-here='aaa'
        >
            {components.map((component) => component)}
        </div>
    );

}

function StructureRow({component}: { component: StructureComponentDto; }): JSX.Element {
    const [structureComponent, setStructureComponent] = useState<StructureDto | null>(null);

    useEffect(() => {
        getStructureDtoByStructureId(component.structureComponentId)
            .then((data) => setStructureComponent(data ?? null))
            .catch((error) => console.error('Error fetching structure:', error));
    }, [component.structureComponentId]);

    const recursiveValue = structureComponent ? <AnalyseStructure structureId={structureComponent.id}/> : null;

    return (
        <div style={{alignItems: "start", verticalAlign: "top"}}>
            <div style={{borderSpacing: "0px"}}>
                <div style={{
                    backgroundColor: (component.classificationId == 1 ? "red" :
                        (component.classificationId == -1 ? "blue" : "grey")),
                    margin: "0px auto auto auto",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    height: "40px",
                }}>
                    <a
                        style={{
                            textDecoration: "none",
                            color: "white",
                            fontWeight: "bold",
                            fontFamily: "sans-serif",
                            fontSize: "18px",
                        }}
                       href={"/search?query=" + component.structureComponentCharacterString}
                    >
                        {component.structureComponentCharacterString || ''}
                    </a>
                </div>
                <div>
                    {recursiveValue}
                </div>
            </div>
        </div>
    );
}

function DrawPronunciationEvolution({pronunciationId}: {pronunciationId: number | undefined}): JSX.Element {
    const [pronunciation, setPronunciation] = useState<Pronunciation | null>(null);
    useEffect(() => {
        PronunciationService.findById(pronunciationId ?? undefined).then(data => setPronunciation(data ?? null))
            .catch(error => console.error('Error fetching pronunciation:', error));
    }, [pronunciationId]);

    if (!pronunciation) {
        return <div></div>;
    }

    const ancestors = <DrawPronunciationAncestors pronunciationId={pronunciationId}/>;
    const descendants = <DrawPronunciationDescendants pronunciationId={pronunciationId}/>;
    return <div
        style={{
            display: 'inline-flex',
            gap: '10px',
            padding: '10px',
            // justifyContent: 'center',
            alignItems: 'center',
        }}
    >
        {ancestors}
        <div style={{
            padding: '10px',
            gap: '10px',
            borderLeft: '2px solid var(--lumo-contrast-20pct)',
            margin: '0 auto',
            color: 'var(--lumo-primary-text-color)',
        }}>
            {pronunciation.string}
        </div>
        {descendants}
    </div>
}

function DrawPronunciationAncestors({pronunciationId}: {pronunciationId: number | undefined}): JSX.Element {
    const [ancestors, setAncestors] = useState<PronunciationEvolutionDto[] | null>(null);
    useEffect(() => {
        if (!pronunciationId) {
            setAncestors(null);
            return;
        }

        PronunciationEvolutionService.findByToPronunciationId(pronunciationId ?? undefined)
            .then(data => data?.filter(evolution => evolution !== undefined))
            .then(data => EntityMapper.toPronunciationEvolutionDtoList(data ?? []))
            .then(data => data?.filter(dto => dto !== undefined))
            .then(data => setAncestors(data ?? null))
            .catch(error => console.error('Error fetching pronunciation evolutions:', error));
    }, [pronunciationId]);

    if (!ancestors || ancestors.length === 0) {
        return <div></div>;
    }

    return (
        <div

        >
            {ancestors.map((ancestor, index) => (
                <div
                    key={index}
                    style={{
                        display: 'flex',
                    }}
                >
                    <DrawPronunciationAncestors pronunciationId={ancestor.fromPronunciationId}/>
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                            padding: '10px',
                            borderLeft: '2px solid var(--lumo-contrast-20pct)',
                        }}
                    >
                        {ancestor.fromPronunciationString} →
                    </div>
                </div>
            ))}
        </div>
    );
}

function DrawPronunciationDescendants({pronunciationId}: {pronunciationId: number | undefined}): JSX.Element {
    const [descendants, setDescendants] = useState<PronunciationEvolutionDto[] | null>(null);
    useEffect(() => {
        if (!pronunciationId) {
            setDescendants(null);
            return;
        }

        PronunciationEvolutionService.findByFromPronunciationId(pronunciationId ?? undefined)
            .then(data => data?.filter(evolution => evolution !== undefined))
            .then(data => EntityMapper.toPronunciationEvolutionDtoList(data ?? []))
            .then(data => data?.filter(dto => dto !== undefined))
            .then(data => setDescendants(data ?? null))
            .catch(error => console.error('Error fetching pronunciation evolutions:', error));
    }, [pronunciationId]);

    if (!descendants || descendants.length === 0) {
        return <div></div>;
    }

    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                padding: '10px',
                borderLeft: '2px solid var(--lumo-contrast-20pct)',
            }}
        >
            {descendants.map((descendant, index) => (
                <div
                    key={index}
                >
                    <div>
                        → {descendant.toPronunciationString}
                    </div>
                    <DrawPronunciationDescendants pronunciationId={descendant.toPronunciationId}/>
                </div>
            ))}
        </div>
    );
}

function DrawMeaningEvolution({meaningId}: {meaningId: number | undefined}): JSX.Element {
    const [meaning, setMeaning] = useState<Meaning | null>(null);
    useEffect(() => {
        MeaningService.findById(meaningId)
            .then(data => setMeaning(data ?? null));
    }, [meaningId]);

    if (!meaning) {
        return <div></div>;
    }

    return (
        <>
            <div style={{paddingLeft: '16px'}}>
                {meaning?.explanations?.map((explanation, idx) =>
                    explanation ? (
                        <div
                            key={explanation.id ?? idx}
                            style={{
                                marginBottom: '20px',
                                padding: '15px',
                                background: 'var(--lumo-contrast-5pct)',
                                borderRadius: '6px',
                            }}
                        >
                            <div
                                style={{
                                    fontSize: '16px',
                                    color: 'var(--lumo-body-text-color)',
                                    marginBottom: '10px',
                                    fontWeight: '500',
                                }}
                            >
                                {idx + 1}. {explanation.description ?? ''}
                            </div>
                        </div>
                    ) : null
                )}
            </div>
            {meaning.origin &&
                <div
                    style={{
                        textAlign: 'center',
                        fontSize: '14px',
                    }}
                >
                    ↑
                </div>
            }
            <DrawMeaningEvolution meaningId={meaning?.origin?.id}/>
        </>
    );
}

const colors = [
    '000000', '000055', '0000AA', '0000FF', '005500', '005555', '0055AA', '0055FF',
    '00AA00', '00AA55', '00AAAA', '00AAFF', '00FF00', '00FF55', '00FFAA', '00FFFF',
    '550000', '550055', '5500AA', '5500FF', '555500', '555555', '5555AA', '5555FF',
    '55AA00', '55AA55', '55AAAA', '55AAFF', '55FF00', '55FF55', '55FFAA', '55FFFF',
    'AA0000', 'AA0055', 'AA00AA', 'AA00FF', 'AA5500', 'AA5555', 'AA55AA', 'AA55FF',
    'AAAA00', 'AAAA55', 'AAAAAA', 'AAAAFF', 'AAFF00', 'AAFF55', 'AALFAA', 'AAFFFF',
    'FF0000', 'FF0055', 'FF00AA', 'FF00FF', 'FF5500', 'FF5555', 'FF55AA', 'FF55FF',
    'FFAA00', 'FFAA55', 'FFAAAA', 'FFAAFF', 'FFFF00', 'FFFF55', 'FFFFAA', 'FFFFFF'
];

function DrawEntityYear({entityId}: {entityId: number | undefined}): JSX.Element {
    const startYear = 1000;
    const endYear = 2000;
    const [sources, setSources] = useState<Source[] | null>(null);
    useEffect(() => {
        SourceService.findByEntityId(entityId ?? undefined)
            .then(data => data?.filter(source => source !== undefined))
            .then(data => setSources(data ?? null))
            .catch(error => console.error('Error fetching sources:', error));
    }, [entityId]);
    return (
        <div
            style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
            }}
        >
            {startYear}
            <div
                style={{
                    display: 'flex',
                    width: '100%',
                    position: 'relative',
                }}
            >
                <div
                    style={{
                        height: '20px',
                        width: '100%',
                        backgroundColor: 'lightgrey',
                        border: '2px solid black',
                        borderRadius: '10px',
                        boxSizing: 'border-box',
                    }}
                />
                {sources?.map((source, index) => {
                    const fromPercentage = ((source.startYear ?? startYear) - startYear) / (endYear - startYear);
                    const toPercentage = ((source.endYear ?? endYear) - startYear) / (endYear - startYear);
                    let colorValue = '#' + colors[Math.round(Math.random() * colors.length)];
                    return (
                        <div
                            key={index}
                            style={{
                                position: 'absolute',
                                left: `calc(${fromPercentage * 100}%)`,
                                width: `calc(${(toPercentage - fromPercentage) * 100}%)`,
                                height: '20px',
                                backgroundColor: colorValue,
                                border: '2px solid black',
                                borderRadius: '10px',
                                boxSizing: 'border-box',
                            }}
                            title={source.nameQngu + ' (' + (source.startYear ?? '?') + ' - ' + (source.endYear ?? '?') + ')'}
                        />
                    );
                }
                )}
            </div>
            {endYear}
        </div>
    );
}

let structureTypes = ['⿰', '⿲', '⿱', '⿳' , '⿸', '⿺', '⿹', '⿽', '⿵', '⿷', '⿶', '⿼', '⿴', '⿻'];
let verticalGroup = ['⿱', '⿳'];
let horizontalGroup = ['⿰', '⿲'];
let wrapGroup = ['⿸', '⿺', '⿹', '⿽', '⿵', '⿷', '⿶', '⿼', '⿴'];
let tripleGroup = ['⿳', '⿲'];
let wrapCentreGroup = ['⿵', '⿷', '⿶', '⿼', '⿴'];
let stackGroup = ['⿻'];

async function calcStructureWidthHeight(structureId: number | undefined): Promise<[number, number]> {
    if (!structureId) return [1, 1];

    let structure: Structure | undefined;
    let structureComponents: StructureComponent[] | undefined = [];
    let structureComponentResults: Structure[] | undefined = [];
    let output: [number, number] = [0, 0];


    structure = await StructureService.findById(structureId);

    // Kích thước cấu tạo giờ nằm trong bảng frontend (utils/structureMetricsTable)
    const metrics = findStructureMetrics(structure?.characterString);

    // console.log(structureId + " " + structure?.structureType?.description + " " + structure?.characterString);
    // case of chu tuong hinh
    if (!structure?.structureType) return [metrics?.width ?? 1, metrics?.height ?? 1];
    if (metrics?.width && metrics?.height) return [metrics.width, metrics.height];

    let structureTypeDescription =  structure.structureType.description;
    // Mỗi bộ là một dòng riêng (cột quantity đã bị bỏ)
    structureComponents = await StructureComponentService.findByStructureId(structure.id)
        .then(data => data?.filter(o => o != undefined) as StructureComponent[] | undefined);
        // .then(data => data?.filter(o => o.structureClassification?.id != 0)) // components from variants are ignored
    structureComponentResults = structureComponents
        ?.map(o => o.structureComponent)
        .filter(o => o != undefined);

    if (structureComponentResults && structureTypeDescription) {
        // console.log("finding structure components for " + structure.characterString + "(" + structureComponentResults.length + "): " + structureComponentResults.map(o => o.characterString + " "));
        await (async () => {
            const promises = structureComponentResults.map((o, index) => {
                if (!structureComponents?.at(index)?.structureClassification?.id) return calcStructureWidthHeight(undefined);
                return calcStructureWidthHeight(o.id);
            })
                .flat()
                .filter(o => o != undefined)
                .map(o => o);
            const results: [number, number][] = await Promise.all(promises);
            // console.log(results);
            output = await aggregateStructureWidthHeight(structureTypeDescription, results, structureComponentResults[0]?.id ?? 0);
        })();

    }
    // console.log(structure.characterString + " " +  structure.width + ", " + structure.height);

    // console.log('here is the output of ' + structure.characterString + ': '+ output.at(0) + ", "  + output.at(1));
    return output;
}

async function aggregateStructureWidthHeight(structureTypeDescription: string, results: [number, number][], firstCompId: number): Promise<[number, number]> {
    if (results.length == 0 || firstCompId == 0) return [1, 1];

    let output: [number, number] = [0, 0];

    if (!wrapGroup.includes(structureTypeDescription)) {
        // console.log(output[0] + ", " + output[1] + "  fr " + structureTypeDescription);
        // console.log(results[0]);
        // console.log(results[1]);
        results.map(o => {
            if (verticalGroup.includes(structureTypeDescription)) {
                output = [max(output[0], o[0]), sum(output[1], o[1])];
            } else if (horizontalGroup.includes(structureTypeDescription)) {
                output = [sum(output[0], o[0]), max(output[1], o[1])];
            } else if (stackGroup.includes(structureTypeDescription)) {
                output = [max(output[0], o[0]), max(output[1], o[1])];
                // console.log(output[0] + ", " + output[1] + "   dm");
            }
        });
    } else {
        const stComp = [results?.at(0)?.at(0) ?? 1, results.at(0)?.at(1) ?? 1];
        const ndComp = [results.at(1)?.at(0) ?? 1, results.at(1)?.at(1) ?? 1];

        let innerSize: [number, number] = [0, 0];
        if (wrapGroup.includes(structureTypeDescription)) {
            const firstComponentMetrics = await StructureService.findById(firstCompId)
                .then(data => findStructureMetrics(data?.characterString));
            innerSize = [firstComponentMetrics?.innerWidth ?? 0, firstComponentMetrics?.innerHeight ?? 0];
        }

        if (!wrapCentreGroup.includes(structureTypeDescription)) {
            output = [max(stComp[0], ndComp[0] + (stComp[0] - innerSize[0])), max(stComp[1], ndComp[1] + (stComp[1] - innerSize[1]))];
        } else {
            switch (structureTypeDescription) {
                case '⿵': case '⿶':
                    output = [sum(ndComp[0], (stComp[0] - innerSize[0])), max(stComp[1], ndComp[1] + (stComp[1] - innerSize[1]))]; break;
                case '⿷': case '⿼':
                    output = [max(stComp[0], ndComp[0] + (stComp[0] - innerSize[0])), sum(ndComp[1], (stComp[1] - innerSize[1]))]; break;
            }
            output = [max(stComp[0], ndComp[0] + (stComp[0] - innerSize[0])), max(stComp[1], ndComp[1] + (stComp[1] - innerSize[1]))];
        }
    }
    return output;
}

function max(x: number | undefined, y: number | undefined) {
    return (x ?? 0) >= (y ?? 0) ? (x ?? 0) : (y ?? 0);
}

function sum(x: number | undefined, y: number | undefined) {
    return (x ?? 0) + (y ?? 0);
}

function DrawStructureInitialiser({ structureId }: { structureId: number | undefined }): JSX.Element {
    return <DrawStructure structureId={structureId} fontSize={[1, 1]} parentStructureType={''} index={-1} key={structureId}/>
}

function DrawStructure({ structureId, fontSize , parentStructureType, index}: { structureId: number | undefined, fontSize: [number, number], parentStructureType: string, index: number }): JSX.Element {
    const [renderTick, setRenderTick] = useState(0);

    useEffect(() => {
        const handleCjkChange = () => {
            setRenderTick(prev => prev + 1);
        };

        window.addEventListener('cjkExtChanged', handleCjkChange);

        return () => {
            window.removeEventListener('cjkExtChanged', handleCjkChange);
        };
    }, []);


    const [structure, setStructure] = useState<Structure | undefined>(undefined);

    useEffect(() => {
        StructureService.findById(structureId).then(o => setStructure(o));
    }, [structureId]);

    const [structureComponents, setStructureComponents] = useState<StructureComponent[] | undefined>(undefined);
    const [structures, setStructures] = useState<Structure[] | undefined>(undefined);
    const [idsStructureTokens, setIdsStructureTokens] = useState<(string | number)[] | null>(null);

    // load components when structureId changes
    useEffect(() => {
        let fetchedId = structureId;

        if (!fetchedId) { setStructureComponents(undefined); return; }
        StructureComponentService.findByStructureId(fetchedId)
            .then(data => data?.filter(o => o != undefined))
            .then(data =>
                data?.sort((o1, o2) => (o1.id?.position ?? 0) - (o2.id?.position ?? 0)))
            .then(filtered => setStructureComponents(filtered ?? undefined))
            .catch(err => console.error(err));
    }, [structureId]);

    // update structures when structureComponents changes
    useEffect(() => {
        if (!structureComponents) { setStructures(undefined); return; }
        const arr = structureComponents
            .map(o => o.structureComponent)
            .filter((s): s is Structure => s !== undefined);
        setStructures(arr);
    }, [structureComponents]);

    // Chữ không hiển thị: ưu tiên IDS của Character để tránh dùng component quan hệ
    // cũ, ví dụ 礼 phải dùng ⿰礻乚 thay vì quan hệ ⿰礻乙.
    useEffect(() => {
        let cancelled = false;
        // Chuẩn hoá bộ phận (雨 -> ⻗ ở trên, 金 -> 釒 ở trái, …) ngay khi nhận ids
        const ids = normalizeIdsComponents(structure?.character?.ids);
        const unicode = structure?.character?.unicode;
        if (!ids || unicode == null || inSupportedCjkRange(unicode)) {
            setIdsStructureTokens(null);
            return;
        }

        loadAllStructures()
            .then(allStructures => {
                if (!cancelled) {
                    setIdsStructureTokens(idsToStructureTokens(ids, allStructures));
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setIdsStructureTokens(null);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [structure]);

    let description = structure?.structureType?.description;

    let structureIds = structures?.map(o => o.id).filter(o => o != undefined);
    const structureIdsKey = JSON.stringify(structureIds);

    // 3 truong hop
    // 1: don thuan cau tao long khong co cau tao con (逐)
    // 2: cau tao long co cau tao con nhung trong do khong co cau tao long (翹 co 堯 thuoc cau tao doc)
    // 3: co cau tao long chua cau tao long (𱑐 co 逐 long 什)
    // => 1: khong thay doi vi tri, chi can dat kich thuoc cau tao index = 0 la 100% width height
    // => 2: sap xep, phan bo thanh cac cau tao phan bo doc/ngang
    // => 3: xu li khac nhau:
    // 𱑐 => cau tao long + cau tao ngang (辵 long (豕 va 什))

    if (!structure) {
        return (<div></div>);
    }

    // Bước 1: Structure đã xác định một CharacterX tồn tại -> hiển thị theo chữ đó
    const character = structure.character;
    if (character?.unicode != null) {
        // Chữ nằm trong mức hiển thị CJK hiện tại: vẽ thẳng glyph
        if (inSupportedCjkRange(character.unicode)) {
            return <GlyphAdjustment structureId={structureId ?? 0} structureType={parentStructureType ?? ''} fontSize={fontSize} index={index} key={structureId}/>;
        }

        // Chữ quá mới so với mức hiển thị: dựng lại từ IDS của chính chữ đó
        // (đã chuẩn hoá dạng bộ phận theo vị trí, ví dụ 雨 -> ⻗ khi ở trên)
        const ids = normalizeIdsComponents(character.ids);
        if (ids) {
            const idsCharacters = Array.from(ids);

            // IDS chỉ gồm đúng một chữ, không có ký tự bao (ví dụ "爫"):
            // DrawStructureTree cần toán tử ở đầu nên sẽ vẽ ra khung rỗng.
            if (idsCharacters.length === 1) {
                return <GlyphAdjustment character={idsCharacters[0]} structureType={parentStructureType ?? ''} fontSize={fontSize} index={index}/>;
            }

            if (idsStructureTokens && idsStructureTokens.length > 1) {
                return (
                    <div style={{display: 'flex'}}>
                        <DrawStructureTree input={idsStructureTokens} fontSize={fontSize} key={JSON.stringify(idsStructureTokens)}/>
                    </div>
                );
            }
            // Có bộ lá chưa có Structure: vẽ trực tiếp từ các ký tự trong IDS
            const idsTree = parseIdsRenderTree(ids);
            if (idsTree) {
                return (
                    <div style={{display: 'flex'}}>
                        <IdsRenderTree node={idsTree} widthEm={fontSize[0]} heightEm={fontSize[1]}/>
                    </div>
                );
            }
        }
    }

    // Bước 2: không có chữ (hoặc không dựng được từ IDS) -> dùng quan hệ cấu tạo
    if (!structureIdsKey || !description || !structureTypes.includes(description)) {
        return (<div></div>);
    }

    const output: (string | number)[] = [description, ...(structureIds ?? [])];

    return (
        <div
            style={{
                display: 'flex',
            }}
        >
            <DrawStructureTree input={output} fontSize={fontSize} key={JSON.stringify(output)}/>
        </div>
    );

}

/** Chữ đã có trong dữ liệu dùng để thay cho một cấu tạo. */
type CompositionSubstitute = { character: string; structureId?: number };

// Xâu IDS của mỗi structure (null = không giải được) — giữ lại để khỏi gọi lại nhiều lần
const structureIdsCache = new Map<number, string | null>();
// Kết quả tra chữ thay thế theo xâu IDS (null = không có chữ hiển thị được)
const substituteCache = new Map<string, CompositionSubstitute | null>();
let substituteCacheListenerAttached = false;
let allStructuresPromise: Promise<Structure[]> | undefined;
let idsTokenMapSource: Structure[] | undefined;
let idsTokenMap: Map<number, number> | undefined;

const idsOperandCount: Record<string, number> = {
    '⿰': 2, '⿱': 2, '⿲': 3, '⿳': 3,
    '⿸': 2, '⿺': 2, '⿹': 2, '⿽': 2,
    '⿵': 2, '⿷': 2, '⿶': 2, '⿼': 2,
    '⿴': 2, '⿻': 2,
};

function loadAllStructures(): Promise<Structure[]> {
    if (!allStructuresPromise) {
        allStructuresPromise = StructureService.findAll()
            .then(list => (list ?? []).filter((item): item is Structure => item != null));
    }
    return allStructuresPromise;
}

/** Đổi IDS của Character thành token StructureTree bằng các cấu tạo của từng lá. */
function idsToStructureTokens(ids: string, structures: Structure[]): (string | number)[] | null {
    if (idsTokenMapSource !== structures) {
        const byUnicode = new Map<number, number>();
        structures.forEach(structure => {
            const unicode = structure.character?.unicode;
            if (unicode != null && structure.id != null && !byUnicode.has(unicode)) {
                byUnicode.set(unicode, structure.id);
            }
        });
        idsTokenMapSource = structures;
        idsTokenMap = byUnicode;
    }
    const byUnicode = idsTokenMap as Map<number, number>;

    const tokens = Array.from(ids);
    const cursor = {index: 0};
    const read = (): (string | number)[] | null => {
        const token = tokens[cursor.index++];
        if (!token) {
            return null;
        }
        const count = idsOperandCount[token];
        if (count == null) {
            const structureId = byUnicode.get(token.codePointAt(0) ?? -1);
            return structureId == null ? null : [structureId];
        }

        const result: (string | number)[] = [token];
        for (let index = 0; index < count; index++) {
            const child = read();
            if (!child) {
                return null;
            }
            result.push(...child);
        }
        return result;
    };

    const result = read();
    return result && cursor.index === tokens.length ? result : null;
}

/** Cây IDS dùng khi một bộ lá chưa có Structure nên không dựng được DrawStructureTree. */
type IdsRenderNode =
    | {kind: 'leaf'; character: string}
    | {kind: 'operator'; operator: string; children: IdsRenderNode[]};

/** Vị trí ô trong của các cấu tạo bao — giống bảng dùng trong DrawStructureTree. */
const idsWrapLayout: Record<string, {justify: 'start' | 'center' | 'end'; align: 'start' | 'center' | 'end'}> = {
    '⿸': {justify: 'end', align: 'end'},
    '⿺': {justify: 'end', align: 'start'},
    '⿹': {justify: 'start', align: 'end'},
    '⿽': {justify: 'start', align: 'start'},
    '⿵': {justify: 'center', align: 'end'},
    '⿷': {justify: 'end', align: 'center'},
    '⿶': {justify: 'center', align: 'start'},
    '⿼': {justify: 'start', align: 'center'},
    '⿴': {justify: 'center', align: 'center'},
};

function parseIdsRenderTree(ids: string): IdsRenderNode | null {
    const tokens = Array.from(ids);
    const cursor = {index: 0};
    const read = (): IdsRenderNode | null => {
        const token = tokens[cursor.index++];
        if (!token) {
            return null;
        }
        const operandCount = idsOperandCount[token];
        if (operandCount == null) {
            return {kind: 'leaf', character: token};
        }
        const children: IdsRenderNode[] = [];
        for (let childIndex = 0; childIndex < operandCount; childIndex++) {
            const child = read();
            if (!child) {
                return null;
            }
            children.push(child);
        }
        return {kind: 'operator', operator: token, children};
    };

    const root = read();
    return root && cursor.index === tokens.length ? root : null;
}

/**
 * Vẽ cây IDS bằng chính các ký tự thành phần (không cần dữ liệu Structure),
 * dùng GlyphAdjustment để hình dạng khớp với những khu vực khác.
 */
function IdsRenderTree({node, widthEm, heightEm, parentOperator, index}: {
    node: IdsRenderNode;
    widthEm: number;
    heightEm: number;
    parentOperator?: string;
    index?: number;
}): JSX.Element {
    const centred: CSSProperties = {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1,
        overflow: 'visible',
    };

    if (node.kind === 'leaf') {
        const boxScale: [number, number] = [heightEm > 0 ? widthEm / heightEm : 1, 1];
        const glyph = parentOperator
            ? <GlyphAdjustment
                character={node.character}
                structureType={parentOperator}
                index={index ?? -1}
                fontSize={boxScale}
            />
            : node.character;
        return (
            <div style={{...centred, width: `${widthEm}em`, height: `${heightEm}em`}}>
                <div style={{display: 'inline-block', fontSize: `${heightEm}em`, lineHeight: 1, whiteSpace: 'nowrap'}}>
                    {glyph}
                </div>
            </div>
        );
    }

    const children = node.children;
    const box: CSSProperties = {
        position: 'relative',
        width: `${widthEm}em`,
        height: `${heightEm}em`,
    };
    const wrap = idsWrapLayout[node.operator];

    if (wrap) {
        const innerWidthEm = widthEm / 2;
        const innerHeightEm = heightEm / 2;
        const leftEm = wrap.justify === 'start'
            ? 0
            : wrap.justify === 'center'
                ? (widthEm - innerWidthEm) / 2
                : widthEm - innerWidthEm;
        const topEm = wrap.align === 'start'
            ? 0
            : wrap.align === 'center'
                ? (heightEm - innerHeightEm) / 2
                : heightEm - innerHeightEm;
        return (
            <div style={box}>
                <div style={{position: 'absolute', inset: 0}}>
                    <IdsRenderTree node={children[0]} widthEm={widthEm} heightEm={heightEm} parentOperator={node.operator} index={0}/>
                </div>
                {children[1] && (
                    <div style={{position: 'absolute', left: `${leftEm}em`, top: `${topEm}em`, width: `${innerWidthEm}em`, height: `${innerHeightEm}em`}}>
                        <IdsRenderTree node={children[1]} widthEm={innerWidthEm} heightEm={innerHeightEm} parentOperator={node.operator} index={1}/>
                    </div>
                )}
            </div>
        );
    }

    if (node.operator === '⿻') {
        return (
            <div style={box}>
                {children.map((child, childIndex) => (
                    <div key={childIndex} style={{position: 'absolute', inset: 0}}>
                        <IdsRenderTree node={child} widthEm={widthEm} heightEm={heightEm} parentOperator={node.operator} index={childIndex}/>
                    </div>
                ))}
            </div>
        );
    }

    const vertical = verticalGroup.includes(node.operator);
    const share = children.length > 0 ? 1 / children.length : 1;
    return (
        <div style={box}>
            {children.map((child, childIndex) => {
                const childWidthEm = vertical ? widthEm : widthEm * share;
                const childHeightEm = vertical ? heightEm * share : heightEm;
                const position: CSSProperties = vertical
                    ? {position: 'absolute', left: 0, top: `${childIndex * childHeightEm}em`}
                    : {position: 'absolute', top: 0, left: `${childIndex * childWidthEm}em`};
                return (
                    <div key={childIndex} style={position}>
                        <IdsRenderTree node={child} widthEm={childWidthEm} heightEm={childHeightEm} parentOperator={node.operator} index={childIndex}/>
                    </div>
                );
            })}
        </div>
    );
}

/** Đổi mức hiển thị CJK thì phải xét lại xem chữ nào còn hiển thị được. */
function attachSubstituteCacheListener() {
    if (substituteCacheListenerAttached || typeof window === 'undefined') {
        return;
    }
    substituteCacheListenerAttached = true;
    window.addEventListener('cjkExtChanged', () => substituteCache.clear());
}

/**
 * Xâu IDS của một cấu tạo: ưu tiên IDS của chính cấu tạo con (đã được chuẩn hoá
 * trong Character), sau đó mới dựng từ quan hệ StructureComponent làm fallback.
 */
async function resolveStructureIds(structureId: number | undefined, depth = 0): Promise<string | null> {
    if (!structureId || depth > 8) {
        return null;
    }
    if (structureIdsCache.has(structureId)) {
        return structureIdsCache.get(structureId) ?? null;
    }

    let ids: string | null = null;
    try {
        const structure = await StructureService.findById(structureId);
        const known = structure?.character?.ids?.trim();
        if (known) {
            ids = known;
        }
        const operator = structure?.structureType?.description;
        const components = structure?.id != null
            ? await StructureComponentService.findByStructureId(structure.id)
            : undefined;
        const childStructureIds = (components ?? [])
            .filter(o => o != null)
            .sort((o1, o2) => (o1.id?.position ?? 0) - (o2.id?.position ?? 0))
            .map(o => o.structureComponent?.id)
            .filter((id): id is number => id != null);
        if (!ids && operator && childStructureIds.length > 0) {
            const childIds: string[] = [];
            for (const childStructureId of childStructureIds) {
                const childIdsValue = await resolveStructureIds(childStructureId, depth + 1);
                if (!childIdsValue) {
                    childIds.length = 0;
                    break;
                }
                childIds.push(childIdsValue);
            }
            if (childIds.length === childStructureIds.length) {
                ids = operator + childIds.join('');
            }
        }

    } catch {
        ids = null;
    }

    structureIdsCache.set(structureId, ids);
    return ids;
}

/** Xâu IDS của một dãy token [ký tự bao, bộ 1, bộ 2, …]; null nếu có bộ chưa giải được. */
async function resolveTokenTreeIds(input: (string | number)[]): Promise<string | null> {
    if (input.length === 0) {
        return null;
    }
    if (input.length === 1 && !structureTypes.includes(input[0] as string)) {
        return resolveStructureIds(input[0] as number);
    }
    const operator = input[0] as string;
    if (!structureTypes.includes(operator)) {
        return null;
    }
    const childIdList: string[] = [];
    for (const child of splitStructureSequence(input)) {
        const childIds = await resolveTokenTreeIds(child);
        if (!childIds) {
            return null;
        }
        childIdList.push(childIds);
    }
    return childIdList.length > 0 ? operator + childIdList.join('') : null;
}

/**
 * Kiểm tra đệ quy một cấu tạo: nếu các bộ con giải được thành một xâu IDS trùng khít
 * với chữ đã có trong dữ liệu và chữ đó hiển thị được ở mức CJK hiện tại thì dùng chữ đó.
 */
async function resolveTreeSubstitute(input: (string | number)[]): Promise<CompositionSubstitute | null> {
    // Bộ đơn đã được vẽ bằng chính ký tự của nó, chỉ cần xét cấu tạo có ký tự bao
    if (input.length < 2 || !structureTypes.includes(input[0] as string)) {
        return null;
    }
    attachSubstituteCacheListener();

    const ids = await resolveTokenTreeIds(input);
    if (!ids) {
        return null;
    }
    if (substituteCache.has(ids)) {
        return substituteCache.get(ids) ?? null;
    }

    let substitute: CompositionSubstitute | null = null;
    try {
        const matches = await findCompositionMatches(ids, 8);
        for (const match of matches ?? []) {
            if (!match || !match.exact || !match.character) {
                continue;
            }
            const codePoint = match.unicode ?? match.character.codePointAt(0);
            // Chữ quá mới so với mức hiển thị thì giữ nguyên bản dựng từ các bộ
            if (codePoint == null || !inSupportedCjkRange(codePoint)) {
                continue;
            }
            substitute = {character: match.character, structureId: match.structureId};
            break;
        }
    } catch {
        substitute = null;
    }

    substituteCache.set(ids, substitute);
    return substitute;
}

/** Vẽ chữ đã có thay cho một cấu tạo, giữ đúng khung kích thước của cấu tạo đó. */
function SubstitutedGlyph({substitute, fontSize}: {substitute: CompositionSubstitute, fontSize: [number, number]}): JSX.Element {
    const [widthEm, heightEm] = fontSize;
    const box = {
        width: `${widthEm}em`,
        height: `${heightEm}em`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'visible',
        lineHeight: 1,
    } as const;

    if (substitute.structureId != null) {
        // Dùng lại bộ dựng chữ của ứng dụng để hình dạng khớp với nơi khác
        return (
            <div style={{...box}} title={`Cấu tạo này đã có chữ: ${substitute.character}`}>
                <DrawStructure
                    structureId={substitute.structureId}
                    fontSize={[1, 1]}
                    parentStructureType={''}
                    index={-1}
                />
            </div>
        );
    }

    // Chữ có ids nhưng chưa có cấu tạo: hiển thị thẳng ký tự
    return (
        <div style={{...box}} title={`Cấu tạo này đã có chữ: ${substitute.character}`}>
            <span
                style={{
                    fontSize: `${heightEm}em`,
                    lineHeight: 1,
                    whiteSpace: 'nowrap',
                    transform: `scaleX(${heightEm > 0 ? widthEm / heightEm : 1})`,
                }}
            >
                {substitute.character}
            </span>
        </div>
    );
}

function DrawStructureTree({input, fontSize}: {input: (string | number)[], fontSize: [number, number]}): JSX.Element {
    // console.log('input: ' + input);
    const [structureType, setStructureType] = useState<string>("null");
    const inputKey = JSON.stringify(input);
    // Cấu tạo này (hoặc cấu tạo con bên trong) đã có chữ hiển thị được trong dữ liệu
    const [substitute, setSubstitute] = useState<CompositionSubstitute | null | undefined>(undefined);
    useEffect(() => {
        let cancelled = false;
        setSubstitute(undefined);
        resolveTreeSubstitute(input)
            .then(result => { if (!cancelled) setSubstitute(result); })
            .catch(() => { if (!cancelled) setSubstitute(null); });
        return () => { cancelled = true; };
    }, [inputKey]);
    const [splitSequences, setSplitSequences]= useState<(string | number)[][]>([]);
    const [adjustedStructureSequences, setAdjustedStructureSequences] = useState<(string | number)[]>([]);
    useEffect(() => {
        adjustStructureTree(input)
            .then(adjusted => setAdjustedStructureSequences(adjusted))
            .catch(err => console.error(err));
    }, [inputKey]);
    useEffect(() => {
        setStructureType(adjustedStructureSequences[0] as string);
    }, [adjustedStructureSequences]);
    useEffect(() => {
        setSplitSequences(splitStructureSequence(adjustedStructureSequences));
    }, [adjustedStructureSequences]);
    // const splitSequences =
    // useMemo(async () => splitStructureSequence(await adjustStructureTree(input)), [inputKey]);
    const [sizeList, setSizeList]= useState<[number, number][]>(Array.of());
    const [totalSize, setTotalSize] = useState<[number, number]>([0, 0]);
    const [firstStructure, setFirstStructure] = useState<Structure | undefined>(undefined);

    // console.log(splitSequences);

    useEffect(() => {
        let isActive = true;
        let tempSizeList: [number, number][] = [];
        (async () => {
            for (let i = 0; i < splitSequences.length; i++) {
                tempSizeList.push(await aggregateStructureTreeWidthHeight(splitSequences[i]));
                // console.log('splitSequence: ' + splitSequences[i] + " size: " + tempSizeList.at(-1));
            }
            if (isActive) setSizeList(tempSizeList);
        })();
        return () => { isActive = false; };
    }, [splitSequences]);

    useEffect(() => {
        let isActive = true;
        aggregateStructureTreeWidthHeight(adjustedStructureSequences).then(o => {
            if (isActive) setTotalSize(o);
        });
        return () => { isActive = false; };
    }, [adjustedStructureSequences]);

    useEffect(() => {
        let isActive = true;
        StructureService.findById(Number.parseInt(splitSequences[0] as unknown as string))
            .then(data => {
                if (isActive) setFirstStructure(data);
            });
        return () => { isActive = false; };
    }, [splitSequences[0]]);


    let flexDirection = 'row';
    let justification = '';
    let alignment = '';

    switch (structureType) {
        case '⿰': flexDirection = 'row'; break;
        case '⿱': flexDirection = 'column'; break;
        //⿰⿲⿱⿳⿸⿺⿹⿽⿵⿷⿶⿼⿴⿻
        case '⿲': flexDirection = 'row'; break;
        case '⿳': flexDirection = 'column'; break;
        case '⿸': flexDirection = ''; justification = 'end'; alignment = 'end'; break;
        case '⿺': flexDirection = ''; justification = 'end'; alignment = 'start'; break;
        case '⿹': flexDirection = ''; justification = 'start'; alignment = 'end'; break;
        case '⿽': flexDirection = ''; justification = 'start'; alignment = 'start'; break;
        case '⿵': flexDirection = ''; justification = 'center'; alignment = 'end'; break;
        case '⿷': flexDirection = ''; justification = 'end'; alignment = 'center'; break;
        case '⿶': flexDirection = ''; justification = 'center'; alignment = 'start'; break;
        case '⿼': flexDirection = ''; justification = 'start'; alignment = 'center'; break;
        case '⿴': flexDirection = ''; justification = 'center'; alignment = 'center'; break;
        case '⿻': flexDirection = ''; justification = 'stretch'; alignment = 'stretch'; break;
    }

    // always is from the first component in wrapping structures
    // if the first component of the wrapping structure is already defined in the database
    // (kích thước giờ lấy từ bảng frontend utils/structureMetricsTable)
    const firstStructureMetrics = findStructureMetrics(firstStructure?.characterString);
    let innerPercentSize = [(firstStructureMetrics?.innerWidth ?? 1) / (firstStructureMetrics?.width ?? 1) * fontSize[0],
        (firstStructureMetrics?.innerHeight ?? 1) / (firstStructureMetrics?.height ?? 1) * fontSize[1]];

    if (!sizeList || !splitSequences || sizeList.length !== splitSequences.length || totalSize[0] === 0 || totalSize[1] === 0 || !firstStructure) {
        return <div style={{ width: fontSize[0] + 'em', height: fontSize[1] + 'em' }} ></div>;
    }

    // Kiểm tra đệ quy đã tìm ra chữ hiển thị được cho cấu tạo này: vẽ thẳng chữ đó
    if (substitute) {
        return <SubstitutedGlyph substitute={substitute} fontSize={fontSize}/>;
    }

    // rescale width/height to 100% for the opposite structure type (vertical versus horizontal)
    let percentWidthList = sizeList.map(o => (verticalGroup.includes(structureType)) ? 1 : (o[0] / totalSize[0]));
    let percentHeightList = sizeList.map(o => (horizontalGroup.includes(structureType)) ? 1 : (o[1] / totalSize[1]));

    // rescale to 100% for both width and height when the structure type is wrapping the other
    if (wrapGroup.includes(structureType)) {
        percentWidthList[0] = 1;
        percentHeightList[0] = 1;
        percentWidthList[1] = innerPercentSize[0];
        percentHeightList[1] = innerPercentSize[1];
    }
    // not sure but just consider it is
    else if (stackGroup.includes(structureType)) {
        percentWidthList = [1, 1];
        percentHeightList = [1, 1];
    }
    else if (!tripleGroup.includes(structureType)) {
        if (horizontalGroup.includes(structureType)) {
            // example: 吅， 棗, ... have the first component a little narrower
            if (percentWidthList[0] >= percentWidthList[1]) {
                percentWidthList = [percentWidthList[0] * 0.8, percentWidthList[1] * 1.2];
            }
        }
        // else if (verticalGroup.includes(structureType) &&
        // percentHeightList[0] == percentHeightList[1]) {
        //     percentHeightList = [0.44, 0.56];
        // }
    }


    let marginTop= 0;
    let marginLeft = 0;
    let marginRight = 0;
    let marginBottom = 0;

    if (wrapGroup.includes(structureType)) {
        switch (justification) {
            case 'start':
                marginLeft = 0;
                marginRight = fontSize[0] - innerPercentSize[0];
                break;
            case 'center':
                marginLeft = (fontSize[0] - innerPercentSize[0]) / 2;
                marginRight = (fontSize[0] - innerPercentSize[0]) / 2;
                break;
            case 'end':
                marginLeft = fontSize[0] - innerPercentSize[0];
                marginRight = 0;
                break;
            case 'stretch':
                marginLeft = 0;
                marginRight = 0;
                break;
        }
        switch (alignment) {
            case 'start':
                marginTop = 0;
                marginBottom = fontSize[1] - innerPercentSize[1];
                break;
            case 'center':
                marginTop = (fontSize[1] - innerPercentSize[1]) / 2;
                marginBottom = (fontSize[1] - innerPercentSize[1]) / 2;
                break;
            case 'end':
                marginTop = fontSize[1] - innerPercentSize[1];
                marginBottom = 0;
                break;
            case 'stretch':
                marginTop = 0;
                marginBottom = 0;
                break;
        }
    }
    // console.log("input(): " + input);
    // console.log("structureType(): " + structureType);
    // console.log("splitSequences()(): " + splitSequences);
    // console.log("sizeList: " + sizeList);
    // console.log("totalSize: " + totalSize);
    // console.log("percentWidthList: " + percentWidthList);
    // console.log("percentHeightList: " + percentHeightList);

    return (
        <div
            style={{
                width: fontSize[0] + 'em',
                height: fontSize[1] + 'em',
                position: 'relative',
                padding: 0,
                margin: 0,
            }}
        >
            {splitSequences.map((o, index) => {
                let temp;
                let newFontSize: [number, number] = (wrapGroup.includes(structureType) && index == 1)
                    ? [innerPercentSize[0], innerPercentSize[1]]
                    : [fontSize[0] * percentWidthList[index], fontSize[1] * percentHeightList[index]];

                if (o.length == 1 && !structureTypes.includes(o[0] as string)) {
                    // temp = <GlyphAdjustment structureId={o[0] as number} structureType={structureType} blankColour={'white'} fontSize={fontSize}/>;
                    // if (temp == <div></div>)
                    // console.log('call DrawStructure with structureId= ' + o[0]);
                        temp = <DrawStructure structureId={o[0] as number} fontSize={newFontSize} parentStructureType={structureType} index={index}/>; // receive glyph adjustment here
                } else {
                    temp = <DrawStructureTree input={o} fontSize={newFontSize} />;
                }
                
                let childTop = '0%';
                let childLeft = '0%';
                let childWidth = '100%';
                let childHeight = '100%';

                if (wrapGroup.includes(structureType)) {
                    if (index === 0) {
                        childWidth = '100%';
                        childHeight = '100%';
                    } else if (index === 1) {
                        childTop = (marginTop / fontSize[1] * 100) + '%';
                        childLeft = (marginLeft / fontSize[0] * 100) + '%';
                        childWidth = (innerPercentSize[0] / fontSize[0] * 100) + '%';
                        childHeight = (innerPercentSize[1] / fontSize[1] * 100) + '%';
                    }
                } else if (stackGroup.includes(structureType)) {
                    childWidth = '100%';
                    childHeight = '100%';
                } else if (horizontalGroup.includes(structureType)) {
                    childWidth = (percentWidthList[index] * 100) + '%';
                    let prevWidths = 0;
                    for (let i = 0; i < index; i++) prevWidths += percentWidthList[i];
                    childLeft = (prevWidths * 100) + '%';
                } else if (verticalGroup.includes(structureType)) {
                    childHeight = (percentHeightList[index] * 100) + '%';
                    let prevHeights = 0;
                    for (let i = 0; i < index; i++) prevHeights += percentHeightList[i];
                    childTop = (prevHeights * 100) + '%';
                }

                return (
                    <div
                        key={o[0] as number}
                        style={{
                            position: 'absolute',
                            top: childTop,
                            left: childLeft,
                            width: childWidth,
                            height: childHeight,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxSizing: 'border-box',
                            overflow: 'visible',
                            padding: 0,
                            margin: 0,
                        }}
                    >
                        {temp}
                    </div>
                );
            })}
        </div>
    );
}

async function aggregateStructureTreeWidthHeight(input: (string | number)[]): Promise<[number, number]> {
    // the base case
    if (input.length == 1 && !structureTypes.includes(input[0] as string)) {
        return calcStructureWidthHeight(input[0] as number);
    }

    // let inputCopy = [...input.slice(1)];
    let structureTypeDescription = input[0] as string;
    let sizeList: [number, number][] = [];

    let splitSequences = splitStructureSequence(input);

    for (let i = 0; i < splitSequences.length; i++) {
        sizeList.push(await aggregateStructureTreeWidthHeight(splitSequences[i]));
    }
    // console.log("input of aggre...: ", input);
    // console.log("aggregateStructureTreeWidthHeight: (" + structureTypeDescription + ', ' + sizeList + "): " + aggregateStructureWidthHeight(structureTypeDescription, sizeList));
    let firstCompId = input[1];
    return aggregateStructureWidthHeight(structureTypeDescription, sizeList, firstCompId as number);
}

function splitStructureSequence(input: (string | number)[]): (string | number)[][] {
    let inputSequence = [...input.slice(1)];
    let output: (string | number)[][] = [];
    let queue: (string | number)[] = [];
    let structureDescriptionQueue: string[] = [];
    let tempSequence: (string | number)[] = [];


    // condition to continue the loop
    while (inputSequence.length > 0) {
        let fetchedValue = inputSequence[0];

        queue.push(fetchedValue);
        tempSequence.push(fetchedValue);
        inputSequence = [...inputSequence.slice(1)];
        if (!structureTypes.includes(queue[queue.length - 1] as string)) {
            // if there are no longer structures
            if (structureDescriptionQueue.length == 0) {
                queue = [];
                output.push(tempSequence);
                tempSequence = [];
            } else
            while ((
                queue.length >= 2 &&
                !tripleGroup.includes(structureDescriptionQueue[structureDescriptionQueue.length - 1]) &&
                !structureTypes.includes(queue[queue.length - 2] as string) &&
                !structureTypes.includes(queue[queue.length - 1] as string)) ||
            ((
                queue.length >= 3 &&
                tripleGroup.includes(structureDescriptionQueue[structureDescriptionQueue.length - 1]) &&
                !structureTypes.includes(queue[queue.length - 3] as string) &&
                !structureTypes.includes(queue[queue.length - 2] as string) &&
                !structureTypes.includes(queue[queue.length - 1] as string))))
            {
                if (!tripleGroup.includes(structureDescriptionQueue[structureDescriptionQueue.length - 1])) {
                    queue.pop(); queue.pop(); queue.pop(); queue.push(0); // 0 is the placeholder
                    structureDescriptionQueue.pop();
                } else {
                    queue.pop(); queue.pop(); queue.pop(); queue.pop(); queue.push(0); // 0 is the placeholder
                    structureDescriptionQueue.pop();
                }
            }
            // when the queue is a complete structure sequence
            if (queue.length == 1) {
                queue = [];
                output.push(tempSequence);
                tempSequence = [];
            }
        } else {
            structureDescriptionQueue.push(fetchedValue as string);
        }
    }
    return output;
}

async function adjustStructureTree(input: (string | number)[]): Promise<(string | number)[]> {
    let stTypeDes = input[0] as string;
    let splittedSequences = splitStructureSequence(input);
    let output: (string | number)[] = [stTypeDes];

    // base case
    if (splittedSequences.length <= 1) {
        return input;
    }

    // console.log('input: ' + input);

    let firstStTypeDes = splittedSequences[0][0] as string;
    // let secondStTypeDes = splittedSequences[1][0] as string;
    let firstStSequence = await adjustStructureTree(splittedSequences[0].slice(1));
    // let secondStSequence = await adjustStructureTree(splittedSequences[1].slice(1));
    // let fetchedFromDb = false;

    if (firstStSequence.length == 0) {
        // here means firstStTypeDes is the only structure id instead of firstStSequence
        let tempId = Number.parseInt(firstStTypeDes, 10) as unknown as number;
        const tempStructure = await StructureService.findById(tempId);
        let tempStDesc = tempStructure?.structureType?.description;

        // Ưu tiên IDS của chữ cho cấu tạo con: cột ids đã được chuẩn hoá
        // (礼 -> ⿰礻乚), còn StructureComponent có thể còn dạng cũ (礻 + 乙).
        // normalizeIdsComponents đổi tiếp các bộ phận chung chung theo vị trí.
        const knownIds = normalizeIdsComponents(tempStructure?.character?.ids) || null;
        const idsTokens = knownIds
            ? idsToStructureTokens(knownIds, await loadAllStructures())
            : null;

        const componentSequence = await StructureComponentService.findByStructureId(tempId)
            .then(data => data?.filter(o => o != undefined))
            .then(data => data?.map(o => o.structureComponent))
            .then(data => data?.filter(o => o != undefined))
            .then(data => data?.map(o => o.id))
            .then(data => data?.filter(o => o != undefined));

        let tempStSequence = componentSequence as (string | number)[] | undefined;
        if (idsTokens && idsTokens.length > 1) {
            tempStDesc = idsTokens[0] as string;
            tempStSequence = idsTokens.slice(1);
        }

        if (tempStDesc && tempStSequence) {
            firstStTypeDes = tempStDesc;
            firstStSequence = tempStSequence;
            // fetchedFromDb = true; // marks that the structure fetched does exist in the db
        }
    }

    let firstStSequences = splitStructureSequence([firstStTypeDes, ...firstStSequence]);
    // boolean isTheWrappingCompInSupportedRange =

    output = [stTypeDes, ...splittedSequences.flat()];
    // case 1
    if (wrapGroup.includes(stTypeDes) &&
        !structureTypes.includes(firstStTypeDes)) {
            output = [stTypeDes, firstStTypeDes, ...splittedSequences[1]];
    }

    // case 2
    else if (wrapGroup.includes(stTypeDes) &&
        structureTypes.includes(firstStTypeDes) &&
        !wrapGroup.includes(firstStTypeDes)) {
        // console.log("case 2: " + stTypeDes + " " + firstStTypeDes);

        if (stTypeDes === '⿺' && firstStTypeDes === '⿰') {
            // 𥙩
            if (!findAdjustment(firstStSequences[1] as unknown as string, '⿺', 0)) {
                output = ['⿰', ...firstStSequences[0], '⿺', ...firstStSequences[1], ...splittedSequences[1]];
            }
            // 𢟚
            else output = ['⿰', ...firstStSequences[0], '⿱', ...splittedSequences[1], ...firstStSequences[1]];
        }
        // 黙
        else if (stTypeDes === '⿺' && firstStTypeDes === '⿱') output = ['⿱', '⿰', ...firstStSequences[0], ...splittedSequences[1], ...firstStSequences[1]];
        // 穎
        else if (stTypeDes === '⿹' && firstStTypeDes === '⿰') output = ['⿰', '⿱', ...firstStSequences[0], ...splittedSequences[1], ...firstStSequences[1]];
        // 羅
        else if (stTypeDes === '⿹' && firstStTypeDes === '⿱') output = ['⿱', ...firstStSequences[0], '⿰', ...splittedSequences[1], ...firstStSequences[1]];
        // 修
        else if (stTypeDes === '⿸' && firstStTypeDes === '⿰') output = ['⿰', ...firstStSequences[0], '⿱', ...firstStSequences[1], ...splittedSequences[1]];
        //
        else if (stTypeDes === '⿸' && firstStTypeDes === '⿱') output = ['⿱', ...firstStSequences[0], '⿰', ...firstStSequences[1], ...splittedSequences[1]];
        //
        else if (stTypeDes === '⿽' && firstStTypeDes === '⿱') output = ['⿱', '⿰', ...splittedSequences[1], ...firstStSequences[0], ...firstStSequences[1]];
        //
        else if (stTypeDes === '⿽' && firstStTypeDes === '⿰') output = ['⿰', '⿱', ...splittedSequences[1], ...firstStSequences[0], ...firstStSequences[1]];
        //
        else if (stTypeDes === '⿴' && firstStTypeDes === '⿰') output = ['⿲', ...firstStSequences[0], ...splittedSequences[1], ...firstStSequences[1]];
        //
        else if (stTypeDes === '⿴' && firstStTypeDes === '⿱') output = ['⿳', ...firstStSequences[0], ...splittedSequences[1], ...firstStSequences[1]];
        //
        else if (stTypeDes === '⿵' && firstStTypeDes === '⿱') output = ['⿱', ...firstStSequences[0], '⿴', ...firstStSequences[1], ...splittedSequences[1]];
        //
        else if (stTypeDes === '⿷' && firstStTypeDes === '⿰') output = ['⿰', ...firstStSequences[0], '⿴', ...firstStSequences[1], ...splittedSequences[1]];
        //
        else if (stTypeDes === '⿷' && firstStTypeDes === '⿰') output = ['⿰', ...firstStSequences[0], '⿴', ...firstStSequences[1], ...splittedSequences[1]];
        //
        else if (stTypeDes === '⿶' && firstStTypeDes === '⿱') output = ['⿱', '⿴', ...firstStSequences[0], ...splittedSequences[1], ...firstStSequences[1]];
        //
        else if (stTypeDes === '⿼' && firstStTypeDes === '⿰') output = ['⿰', ...firstStSequences[0], '⿴', ...firstStSequences[1], ...splittedSequences[1]];

        //⿰⿲⿱⿳⿸⿺⿹⿽⿵⿷⿶⿼⿴⿻

    }

    // case 3
    else if (wrapGroup.includes(stTypeDes) &&
        wrapGroup.includes(firstStTypeDes)) {
        // console.log("case 3: " + stTypeDes + " " + firstStTypeDes);
        // 𱑐
        if (stTypeDes === '⿺' && firstStTypeDes === '⿺') output = ['⿺', ...firstStSequences[0], '⿰', ...firstStSequences[1], ...splittedSequences[1]];
        // 逐 ⿶什
        else if (stTypeDes === '⿶' && firstStTypeDes === '⿺') {
            output = ['⿺', ...firstStSequences[0], '⿰', ...splittedSequences[1], ...firstStSequences[1]];
        }
        // suppose ⿹羅車
        else if (stTypeDes === '⿹' && firstStTypeDes === '⿹') {
            output = ['⿱', ...firstStSequences[0], '⿹', ...firstStSequences[1], ...splittedSequences[1]];
        }
    }

    // console.log("output: " + output);

    return output;
}

function ShowImage({link, x, y, width, height, writerHnom, writerQngu, sourceNameHnom, sourceNameQngu}: {
        link: string | undefined,
        x: number | undefined,
        y: number | undefined,
        width: number | undefined,
        height: number | undefined,
        writerHnom: string | undefined,
        writerQngu: string | undefined,
        sourceNameHnom: string | undefined,
        sourceNameQngu: string | undefined,
}) {
    const [imageSize, setImageSize] = useState<{width: number; height: number} | null>(null);

    useEffect(() => {
        if (!link) {
            setImageSize(null);
            return;
        }

        const image = new window.Image();
        image.onload = () => {
            setImageSize({
                width: image.naturalWidth,
                height: image.naturalHeight,
            });
        };
        image.onerror = () => setImageSize(null);
        image.src = link;
    }, [link]);

    if (!link || x == null || y == null || width == null || height == null || !imageSize) {
        return <div />;
    }

    return (
        <>
            <svg
                width={width}
                height={height}
                viewBox={`${x} ${y} ${width} ${height}`}
                style={{display: 'block'}}
            >
                <image
                    href={link}
                    x={0}
                    y={0}
                    width={imageSize.width}
                    height={imageSize.height}
                    preserveAspectRatio="none"
                />
            </svg>
            <div
                title={(sourceNameQngu ?? '') + (writerQngu ? (" (" + writerQngu + ")") : '')}
            >
                <p>{sourceNameHnom ?? ''}</p>
                {(writerHnom ? (<p>{"(" + writerHnom + ")"}</p>) : '')}</div>
        </>

    );
}
