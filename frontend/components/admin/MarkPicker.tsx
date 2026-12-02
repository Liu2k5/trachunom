/* eslint-disable @next/next/no-img-element */
'use client';

import { useEffect, useRef, useState } from 'react';

/** Một vùng chữ nhật theo toạ độ ảnh gốc (pixel). */
export type MarkRect = { x: number; y: number; width: number; height: number };

type Drag = { startX: number; startY: number; currentX: number; currentY: number };

/**
 * Công cụ chọn vùng đánh dấu trên ảnh dẫn chứng: kéo chuột trên ảnh để khoanh
 * một hình chữ nhật, toạ độ được quy đổi về kích thước ảnh gốc (pixel) để lưu
 * vào cơ sở dữ liệu. Các vùng đã có được vẽ đè lên ảnh.
 */
export default function MarkPicker({
    link,
    rects,
    onPick,
}: {
    /** Địa chỉ ảnh của trang tư liệu. */
    link?: string;
    /** Các vùng đã có trên ảnh (để đối chiếu). */
    rects?: { rect: MarkRect; label?: string }[];
    /** Trả về toạ độ vùng vừa kéo (theo pixel của ảnh gốc). */
    onPick: (rect: MarkRect) => void;
}) {
    const stageRef = useRef<HTMLDivElement>(null);
    const imageRef = useRef<HTMLImageElement>(null);
    const [natural, setNatural] = useState<{ width: number; height: number }>();
    const [drag, setDrag] = useState<Drag | null>(null);

    // Ảnh có thể đã tải xong trước khi React gắn onLoad (ảnh trong cache)
    useEffect(() => {
        const image = imageRef.current;
        if (image && image.complete && image.naturalWidth > 0) {
            setNatural({ width: image.naturalWidth, height: image.naturalHeight });
        }
    }, [link]);

    // Khung hiển thị thực của ảnh (bám sát ảnh, không có viền thừa)
    const boxRect = () => stageRef.current?.getBoundingClientRect();

    const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max));

    // Quy đổi toạ độ hiển thị sang toạ độ ảnh gốc
    const toOriginal = (value: number, displayed: number, original?: number) => {
        if (!original || displayed <= 0) {
            return Math.round(value);
        }
        return Math.round((value / displayed) * original);
    };

    // Vùng đang kéo, hiển thị theo phần trăm của khung ảnh
    const stageWidth = stageRef.current?.clientWidth || 0;
    const stageHeight = stageRef.current?.clientHeight || 0;
    const dragging = drag && stageWidth > 0 && stageHeight > 0
        ? {
              left: `${(Math.min(drag.startX, drag.currentX) / stageWidth) * 100}%`,
              top: `${(Math.min(drag.startY, drag.currentY) / stageHeight) * 100}%`,
              width: `${(Math.abs(drag.currentX - drag.startX) / stageWidth) * 100}%`,
              height: `${(Math.abs(drag.currentY - drag.startY) / stageHeight) * 100}%`,
          }
        : null;

    const start = (event: React.MouseEvent<HTMLDivElement>) => {
        const box = boxRect();
        if (!box || box.width <= 0 || box.height <= 0) {
            return;
        }
        const x = clamp(event.clientX - box.left, box.width);
        const y = clamp(event.clientY - box.top, box.height);
        setDrag({ startX: x, startY: y, currentX: x, currentY: y });
    };

    const move = (event: React.MouseEvent<HTMLDivElement>) => {
        if (!drag) {
            return;
        }
        const box = boxRect();
        if (!box) {
            return;
        }
        setDrag({
            ...drag,
            currentX: clamp(event.clientX - box.left, box.width),
            currentY: clamp(event.clientY - box.top, box.height),
        });
    };

    const finish = (event: React.MouseEvent<HTMLDivElement>) => {
        if (!drag) {
            return;
        }
        const box = boxRect();
        setDrag(null);
        if (!box || box.width <= 0 || box.height <= 0) {
            return;
        }
        const endX = clamp(event.clientX - box.left, box.width);
        const endY = clamp(event.clientY - box.top, box.height);
        const left = Math.min(drag.startX, endX);
        const top = Math.min(drag.startY, endY);
        const width = Math.abs(endX - drag.startX);
        const height = Math.abs(endY - drag.startY);
        // Bỏ qua cú bấm không kéo (vùng quá nhỏ)
        if (width < 4 || height < 4) {
            return;
        }
        onPick({
            x: toOriginal(left, box.width, natural?.width),
            y: toOriginal(top, box.height, natural?.height),
            width: toOriginal(width, box.width, natural?.width),
            height: toOriginal(height, box.height, natural?.height),
        });
    };

    if (!link) {
        return <p className="small text-secondary mb-0">Chọn (hoặc lưu) một ảnh có liên kết để đánh dấu.</p>;
    }

    const hasNatural = natural != null && natural.width > 0 && natural.height > 0;

    return (
        <div className="mark-picker">
            <div
                ref={stageRef}
                className="mark-picker__stage"
                onMouseDown={start}
                onMouseMove={move}
                onMouseUp={finish}
                onMouseLeave={() => setDrag(null)}
            >
                <img
                    ref={imageRef}
                    className="mark-picker__image"
                    src={link}
                    alt="Ảnh dẫn chứng"
                    onLoad={event =>
                        setNatural({
                            width: event.currentTarget.naturalWidth,
                            height: event.currentTarget.naturalHeight,
                        })
                    }
                />
                {hasNatural &&
                    (rects ?? []).map((item, index) => (
                        <span
                            key={`${item.label ?? 'mark'}-${index}`}
                            className="mark-picker__rect"
                            style={{
                                left: `${(item.rect.x / natural!.width) * 100}%`,
                                top: `${(item.rect.y / natural!.height) * 100}%`,
                                width: `${(item.rect.width / natural!.width) * 100}%`,
                                height: `${(item.rect.height / natural!.height) * 100}%`,
                            }}
                            title={item.label}
                        />
                    ))}
                {dragging && <span className="mark-picker__rect mark-picker__rect--active" style={dragging} />}
            </div>
            <p className="small text-secondary mb-0 mt-1">
                Kéo chuột trên ảnh để khoanh vùng chữ; toạ độ tự điền vào biểu mẫu bên dưới.
                {natural ? ` Ảnh gốc ${natural.width} × ${natural.height}px.` : ''}
            </p>
        </div>
    );
}
