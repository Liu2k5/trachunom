/** @jsxRuntime classic */
import * as React from "react";
import {useEffect, useState} from "react";
import Structure from "Frontend/generated/com/liu/trachunom/entity/structure/Structure";
import {StructureService} from "Frontend/generated/endpoints";
import {inSupportedCjkRange} from "Frontend/utils/displayTroubleshooter";

export {
    GlyphAdjustment as GlyphAdjustment,
    findAdjustment as findAdjustment,
};
function GlyphAdjustment({structureId, structureType, fontSize, index, character: characterOverride}: {
    structureId?: number,
    structureType: string,
    fontSize: [number, number],
    index: number,
    /** Khi đã biết chữ cần vẽ thì không cần tra cứu cấu tạo trong cơ sở dữ liệu. */
    character?: string,
}): React.ReactElement | undefined {
    const [structure, setStructure] = useState<Structure | undefined>(undefined);
    useEffect(() => {
        if (characterOverride || structureId == null) {
            setStructure(undefined);
            return;
        }
        StructureService.findById(structureId).then(o => setStructure(o));
    }, [structureId, characterOverride]);
    let character = characterOverride ?? structure?.characterString ?? '';

    let adjustment = findAdjustment(character, structureType, index) || ['', 1, 1, 0, 0, 0, 0, 0, 0];

    // console.log('structureType ' + structureType + " " + adjustment);

    let glyph = adjustment[0] == '' ? character : adjustment[0];
    let scaleX = adjustment[1] * 1.1; // to make gaps narrower
    let scaleY = adjustment[2] * 1.1;
    let rightMove = adjustment[3];
    let bottomMove = adjustment[4];
    let blankStartX = adjustment[5];
    let blankStartY = adjustment[6];
    let blankEndX = adjustment[7];
    let blankEndY = adjustment[8];

    let width = (blankEndX - blankStartX) + 'em';
    let height = (blankEndY - blankStartY) + 'em';

    return (
        <div
            style={{
                position: 'relative',
                transform: 'scale(' + scaleX * fontSize[0] + ', ' + scaleY * fontSize[1] + ')',
                WebkitMaskImage: `linear-gradient(#000, #000), linear-gradient(#000, #000)`,
                WebkitMaskSize: `${width} ${height}, 100% 100%`,
                WebkitMaskPosition: `${blankStartX}em ${blankStartY}em, 0 0`,
                WebkitMaskRepeat: `no-repeat`,
                WebkitMaskComposite: `destination-out`,
                maskComposite: `exclude`,
            }}
        >
            <div
                style={{
                    position: 'relative',
                    left: rightMove + 'em',
                    top: bottomMove + 'em',
                }}
            >
                {glyph}
            </div>
        </div>
    );
}

function findAdjustment(character: string, structureType: string, index: number):
    ([string, number, number, number, number, number, number, number, number] | undefined) {
    for (let i = 0; i < data.length; i++) {
        if (
            data[i][0] === character && 
            (
                data[i][1].includes(structureType) && 
                (
                    data[i][2] === index ||
                    data[i][2] === -1
                ))
            ) {
            if (
                inSupportedCjkRange(character.codePointAt(0) ?? 0) &&
                (
                    data[i][3] === '' || 
                    inSupportedCjkRange(data[i][3].codePointAt(0) ?? 0))) {
                return [
                    data[i][3], data[i][4], data[i][5], 
                    data[i][6], data[i][7], data[i][8], 
                    data[i][9], data[i][10], data[i][11]];
            }
        }
    }
    // if (['⿸', '⿺', '⿵', '⿶'].includes(structureType)) return ['', 1, 1, 0, 0, 0, 0, 0, 0];
    // if (['⿹', '⿽', '⿵', '⿶'].includes(structureType)) return ['', 1, 0.5, 0, 0, 0, 0, 0, 0];
    return undefined;
}

// index = -1 means any index, 0 means first, 1 means second, etc.
// character, structureType, index, glyph, scaleX, scaleY, rightMove, bottomMove, blankStartX, blankStartY, blankEndX, blankEndY
const data: [string, string, number, string, number, number, number, number, number, number, number, number][] = [
    // ⿰⿲⿱⿳⿸⿺⿹⿽⿵⿷⿶⿼⿴⿻
    // as default font on each os displays these single radicals differently in position of a square
    // (centre or leftmost), it is recommended to adjust the compound characters to prevent it,
    // like 礼 in lieu of 礻
    ['亻', '⿰',   0, '似',   3,   1, 0.33,   0, 0.67,   0.1,1.1,  1.1],
    ['扌', '⿰',   0, '把',   2,   1, 0.33,   0, 0.73,   0,1.1,  1.1],
    ['礻', '⿰',   0, '礼',   2,   1,  0.2,   0,  0.7, 0.0,1.75,  1.1],
    ['衤', '⿰',   0, '补',   2,   1, 0.15,   0, 0.75, 0.0,1.1,  1.0],
    ['氵', '⿰',   0, '泪',   2,   1, 0.33,   0,  0.7, 0.0,1.0 ,  1.0],
    ['飠', '⿰',   0, '飴',   2,   1, 0.25,   0,  0.7, 0.0,1.1 ,  1.0],
    ['貝', '⿰',   0, '財',   2,   1, 0.25,   0,  0.7, 0.0,1.1 ,  1.0],
    ['釒', '⿰',   0, '鉑',   2,   1, 0.25,   0,  0.7, 0.0,1.1 ,  1.0],

    // ['礻', '⿰',   0,   '', 2.5,   1,0.,   0, 0.75, 0.0,1.25,  1],
    ['彳', '⿰',   0,  '' ,   2,   1,   0,   0,    0,   0,   0,    0],
    ['女', '⿰',   0, '如',   2,   1,0.25,   0, 0.75, 0.0,1.25,  1.1],
    ['米', '⿰',   0, '粑', 2.5,   1,0.25,   0, 0.68, 0.0,1.25,  1.1],
    ['口', '⿰',   0, '叫',   2,   1,0.25,   0,  0.7, 0.0,1.5,  1.1],
    ['日', '⿰',   0, '时',2.75,   1,0.30,   0,  0.7, 0.0,1.5,  1.1],

    ['𡿨', '⿰',   1,   '',   1,      0.5,   0,   0,    0,   0,   0,    0],

    // ['日', '⿱',   0, '旦', 1,  1.5,   0,   0,    0,   0,   0,   0],
    ['丶', '⿱',   0,   '',   1,   3,   0,    0,    0,   0,  0,    0],
    ['一', '⿱⿳',   -1,   '', 1,   3,   0,    0,    0,   0,  0,    0],
    ['宀', '⿱⿳',   -1,   '', 1,   3,   0,    0.25,    0,   0,  0,    0],
    ['冖', '⿱⿳',   -1,   '', 1,   3,   0,    0.25,    0,   0,  0,    0],
    ['爫', '⿱⿳',   -1,   '',   1, 2.5,   0.,   0.25,    0,   0,   0,   0],
    ['罒', '⿱⿳',   -1,   '',   1,   2,   0,   0.25,    0,   0,   0,   0],
    ['艹', '⿱⿳',   -1,   '',   1, 2.5,   0,   0.25,    0,   0,   0,   0],


    ['日', '⿱',   1, '昔',   1,  1.67,   0, -0.25,    0,   0,   1,   0.3],
    ['⻗', '⿱',   0,   '',   1,   2,   0,   0.25,    0,   0,   0,   0],

    ['彳', '⿲',   0,  '' , 1.5,   1,   0,   0,    0,   0,   0,    0],
    ['米', '⿲',   1, '粑', 2.5,   1,0.25,   0, 0.68, 0.0,1.25,  1.1],

    ['乚', '⿺',   0,'礼' ,   2,   1,   -0.25,   0,   0,   0,   0.25,   1],
    ['巴', '⿺',   0,'𠀧' ,   1,   1,   0,   0, 0.5,   0,   1,0.75],
    ['辶', '⿺',   0,  '' ,   1,   1,   0,   0,   0,   0,   0,   0],
    ['囗', '⿴',   0,  '' ,   1,   1,   0,   0, 0.1, 0.1, 0.9, 0.9],
    ['门', '⿵',   0,  '' ,   1,   1,   0,   0, 0.1, 0.3, 0.9, 1.0],
    ['門', '⿵',   0,  '' ,   1,   1,   0,   0, 0.1, 0.3, 0.9, 1.0],
    ['冂', '⿵',   0,  '' ,   1,   1,   0,   0, 0.1, 0.2, 0.9, 1.0],
    ['凵', '⿶',   0,  '' ,   1,   1,   0,   0, 0.1, 0.0, 0.9, 0.8],
    ['匚', '⿷',   0,  '' ,   1,   1,   0,   0, 0.2, 0.1, 1.0, 0.9],
    ['匸', '⿷',   0,  '' ,   1,   1,   0,   0, 0.2, 0.1, 1.0, 0.9],
    ['气', '⿹',   0, '氤',   1,   1,   0,   0, 0.13,0.38,0.71, 1.0],
    ['广', '⿸',   0,  '' ,   1,   1,   0,   0, 0.2, 0.3, 1.0, 1.0],
    ['厂', '⿸',   0,  '' ,   1,   1,   0,   0, 0.2, 0.2, 1.0, 1.0],
    ['尸', '⿸',   0,  '' ,   1,   1,   0,   0, 0.2, 0.3, 1.0, 1.0],
    ['户', '⿸',   0,  '' ,   1,   1,   0,   0, 0.2, 0.3, 1.0, 1.0]
];