export default function SearchForm({ defaultValue = '' }: { defaultValue?: string }) {
    return (
        <form action="/search" method="get" className="row g-2 align-items-center">
            <div className="col">
                <label className="visually-hidden" htmlFor="q">
                    Từ cần tra
                </label>
                <input
                    id="q"
                    name="q"
                    type="search"
                    className="form-control form-control-lg"
                    placeholder="Nhập quốc ngữ, chữ Nôm hoặc âm đọc — ví dụ: trời, 𡗶"
                    defaultValue={defaultValue}
                    autoComplete="off"
                    autoFocus
                />
            </div>
            <div className="col-auto">
                <button type="submit" className="btn btn-primary btn-lg">
                    Tra cứu
                </button>
            </div>
        </form>
    );
}
