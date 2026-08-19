import { _getPropertyModel as _getPropertyModel_1, makeObjectEmptyValueCreator as makeObjectEmptyValueCreator_1, NumberModel as NumberModel_1, ObjectModel as ObjectModel_1, StringModel as StringModel_1 } from "@vaadin/hilla-lit-form";
import type SourceDto_1 from "./SourceDto.js";
class SourceDtoModel<T extends SourceDto_1 = SourceDto_1> extends ObjectModel_1<T> {
    static override createEmptyValue = makeObjectEmptyValueCreator_1(SourceDtoModel);
    get id(): NumberModel_1 {
        return this[_getPropertyModel_1]("id", (parent, key) => new NumberModel_1(parent, key, true, { meta: { javaType: "java.lang.Long" } }));
    }
    get nameQngu(): StringModel_1 {
        return this[_getPropertyModel_1]("nameQngu", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get nameHnom(): StringModel_1 {
        return this[_getPropertyModel_1]("nameHnom", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get fullNameQngu(): StringModel_1 {
        return this[_getPropertyModel_1]("fullNameQngu", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get fullNameHnom(): StringModel_1 {
        return this[_getPropertyModel_1]("fullNameHnom", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get description(): StringModel_1 {
        return this[_getPropertyModel_1]("description", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get authorQngu(): StringModel_1 {
        return this[_getPropertyModel_1]("authorQngu", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get authorHnom(): StringModel_1 {
        return this[_getPropertyModel_1]("authorHnom", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get writerQngu(): StringModel_1 {
        return this[_getPropertyModel_1]("writerQngu", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get writerHnom(): StringModel_1 {
        return this[_getPropertyModel_1]("writerHnom", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get styleId(): NumberModel_1 {
        return this[_getPropertyModel_1]("styleId", (parent, key) => new NumberModel_1(parent, key, true, { meta: { javaType: "java.lang.Long" } }));
    }
    get styleDescription(): StringModel_1 {
        return this[_getPropertyModel_1]("styleDescription", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get startYear(): NumberModel_1 {
        return this[_getPropertyModel_1]("startYear", (parent, key) => new NumberModel_1(parent, key, true, { meta: { javaType: "java.lang.Integer" } }));
    }
    get endYear(): NumberModel_1 {
        return this[_getPropertyModel_1]("endYear", (parent, key) => new NumberModel_1(parent, key, true, { meta: { javaType: "java.lang.Integer" } }));
    }
}
export default SourceDtoModel;
