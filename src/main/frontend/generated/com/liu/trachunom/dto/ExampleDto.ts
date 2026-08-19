import type ExampleWordDto_1 from "./ExampleWordDto.js";
interface ExampleDto {
    id?: number;
    hnomString?: string;
    qnguString?: string;
    exampleWords?: Array<ExampleWordDto_1 | undefined>;
    sourceNameQngu?: string;
    sourceNameHnom?: string;
    sourceDescription?: string;
    sourceAuthorQngu?: string;
    sourceAuthorHnom?: string;
    sourceWriterQngu?: string;
    sourceWriterHnom?: string;
    sourceStyleDescription?: string;
    sourceId?: number;
    page?: number;
}
export default ExampleDto;
