/**
 * Mô tả các tài nguyên quản lý từ điển cho bảng điều khiển Next.js.
 * Tham chiếu cách chia tab và các trường nhập của `DictionaryManagementView`
 * (bản Vaadin cũ), nhưng dùng biểu mẫu sinh tự động từ danh sách trường này.
 */

export type AdminFieldType = 'text' | 'number' | 'textarea' | 'checkbox' | 'select';

export type AdminField = {
    key: string;
    label: string;
    type: AdminFieldType;
    /** Khóa dữ liệu của ô chọn trong `/api/admin/lookups`. */
    optionsKey?: string;
    /** Khóa chính: bắt buộc khi thêm mới, chỉ đọc khi sửa (trừ khi `alwaysEditable`). */
    idField?: boolean;
    /** Khóa chính vẫn cho sửa (ví dụ mã Unicode của chữ). */
    alwaysEditable?: boolean;
    /** Đường dẫn tới giá trị trong dòng dữ liệu khi khác tên trường (ví dụ `radical.id`). */
    path?: string;
    placeholder?: string;
};

export type AdminResource = {
    /** Đường dẫn tài nguyên: `/api/admin/{key}`. */
    key: string;
    label: string;
    hint?: string;
    fields: AdminField[];
    /** Các cột hiển thị trong bảng. */
    columns: string[];
    searchPlaceholder?: string;
};

export const ADMIN_RESOURCES: AdminResource[] = [
    {
        key: 'characters',
        label: 'Ký tự',
        hint: 'Tra theo ký tự, mã Unicode (12345 hoặc U+3041) hay một phần xâu IDS.',
        searchPlaceholder: 'Ví dụ: 𡗶, U+315A7, ⿰口',
        fields: [
            { key: 'unicode', label: 'Mã Unicode', type: 'number', idField: true, alwaysEditable: true },
            { key: 'ids', label: 'Xâu mô tả tự hình (IDS)', type: 'text', placeholder: '⿰氵木' },
            { key: 'radicalId', label: 'Bộ thủ', type: 'select', optionsKey: 'radicals', path: 'radical.id' },
            { key: 'additionalStrokeNumber', label: 'Số nét phụ', type: 'number' },
            { key: 'totalStrokeNumber', label: 'Tổng số nét', type: 'number' },
        ],
        columns: ['unicode', 'characterString', 'ids', 'totalStrokeNumber'],
    },
    {
        key: 'entities',
        label: 'Thực thể',
        searchPlaceholder: 'Ví dụ: chẳng, 𱕧, thầy lang',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'structureId', label: 'Cấu tạo', type: 'select', optionsKey: 'structures' },
            { key: 'pronunciationId', label: 'Phát âm', type: 'select', optionsKey: 'pronunciations' },
            { key: 'meaningId', label: 'Ý nghĩa', type: 'select', optionsKey: 'meanings' },
            { key: 'languageId', label: 'Ngôn ngữ', type: 'select', optionsKey: 'languages' },
            { key: 'description', label: 'Mô tả', type: 'textarea' },
            { key: 'compound', label: 'Từ ghép', type: 'checkbox' },
            { key: 'attested', label: 'Có chứng thực', type: 'checkbox' },
            { key: 'standardised', label: 'Đã chuẩn hoá', type: 'checkbox' },
        ],
        columns: ['id', 'hnomString', 'qnguString', 'explanationsString', 'structureString'],
    },
    {
        key: 'structures',
        label: 'Cấu tạo',
        searchPlaceholder: 'Ví dụ: 𱕧 hoặc id 190',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'characterString', label: 'Ký tự', type: 'text', placeholder: '𱕧' },
            { key: 'structureTypeId', label: 'Kiểu cấu tạo', type: 'select', optionsKey: 'structureTypes' },
        ],
        columns: ['id', 'characterString', 'characterWithPronunciationsString'],
    },
    {
        key: 'sources',
        label: 'Nguồn',
        searchPlaceholder: 'Ví dụ: Hợp thái',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'nameQngu', label: 'Tên (Quốc ngữ)', type: 'text' },
            { key: 'nameHnom', label: 'Tên (Hán Nôm)', type: 'text' },
            { key: 'fullNameQngu', label: 'Tên đầy đủ (Quốc ngữ)', type: 'text' },
            { key: 'fullNameHnom', label: 'Tên đầy đủ (Hán Nôm)', type: 'text' },
            { key: 'authorQngu', label: 'Tác giả (Quốc ngữ)', type: 'text' },
            { key: 'authorHnom', label: 'Tác giả (Hán Nôm)', type: 'text' },
            { key: 'writerQngu', label: 'Người chép (Quốc ngữ)', type: 'text' },
            { key: 'writerHnom', label: 'Người chép (Hán Nôm)', type: 'text' },
            { key: 'styleId', label: 'Phong cách', type: 'select', optionsKey: 'styles' },
            { key: 'startYear', label: 'Năm bắt đầu', type: 'number' },
            { key: 'endYear', label: 'Năm kết thúc', type: 'number' },
            { key: 'description', label: 'Mô tả', type: 'textarea' },
        ],
        columns: ['id', 'nameQngu', 'nameHnom', 'startYear', 'endYear'],
    },
    {
        key: 'examples',
        label: 'Ví dụ',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'sourceId', label: 'Nguồn', type: 'select', optionsKey: 'sources' },
            { key: 'page', label: 'Trang', type: 'number' },
        ],
        columns: ['id', 'hnomString', 'qnguString', 'sourceNameQngu', 'page'],
    },
    {
        key: 'pronunciations',
        label: 'Phát âm',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'quocNguId', label: 'Quốc ngữ', type: 'select', optionsKey: 'quocNgus' },
        ],
        columns: ['id', 'pronunciationString', 'characterWithPronunciationsString'],
    },
    {
        key: 'quoc-ngus',
        label: 'Quốc ngữ',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'description', label: 'Cách đọc', type: 'text' },
        ],
        columns: ['id', 'description'],
    },
    {
        key: 'meanings',
        label: 'Ý nghĩa',
        searchPlaceholder: 'Ví dụ: to, lớn',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'originId', label: 'Ý nghĩa nguồn gốc', type: 'select', optionsKey: 'meanings' },
        ],
        columns: ['id', 'explanationsString'],
    },
    {
        key: 'explanations',
        label: 'Giải nghĩa',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'description', label: 'Giải nghĩa', type: 'textarea' },
        ],
        columns: ['id', 'description'],
    },
    {
        key: 'languages',
        label: 'Ngôn ngữ',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'abbreviation', label: 'Viết tắt', type: 'text' },
        ],
        columns: ['id', 'abbreviation'],
    },
    {
        key: 'styles',
        label: 'Phong cách',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'description', label: 'Phong cách', type: 'text' },
        ],
        columns: ['id', 'description'],
    },
    {
        key: 'radicals',
        label: 'Bộ thủ',
        fields: [
            { key: 'id', label: 'ID', type: 'text', idField: true, alwaysEditable: true },
            { key: 'radicalUnicode', label: 'Unicode bộ thủ', type: 'number' },
            { key: 'unicode', label: 'Unicode', type: 'number' },
            { key: 'strokeNumber', label: 'Số nét', type: 'number' },
        ],
        columns: ['id', 'string', 'radicalUnicode', 'unicode', 'strokeNumber'],
    },
];

/** Một dòng dữ liệu trả về từ API quản lý. */
export type AdminRow = Record<string, unknown>;

/** Lựa chọn cho ô chọn trong biểu mẫu. */
export type AdminOption = { id: string; label: string };

export type AdminLookups = Record<string, AdminOption[]>;
