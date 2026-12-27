import {
  type ClipboardEvent,
  type KeyboardEvent,
  type TextareaHTMLAttributes,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  applyFormat,
  commands,
  type Edit,
  imageShortcut,
  insertBlock,
  matches,
  toKeyLabel,
} from "../lib/mdInsert";
import { uploadImage } from "../lib/uploadImage";

/** 文字を入れ替える。execCommand を使うと、⌘Z で元に戻せる */
function applyEdit(area: HTMLTextAreaElement, edit: Edit) {
  area.focus();
  area.setSelectionRange(edit.from, edit.to);
  const isDone = edit.insert
    ? document.execCommand("insertText", false, edit.insert)
    : document.execCommand("delete");
  if (!isDone) {
    area.setRangeText(edit.insert, edit.from, edit.to, "end");
    area.dispatchEvent(new Event("input", { bubbles: true }));
  }
  area.setSelectionRange(edit.selectFrom, edit.selectTo);
}

/** 書式のボタンを上に並べた本文欄。ボタンにキー操作も書いて、早見表を兼ねる */
export function MarkdownEditor(
  props: TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  // 事前生成した HTML と揃えるため、端末の種類は表示後に調べる
  const [isMac, setIsMac] = useState(true);
  useEffect(() => setIsMac(/Mac|iPhone|iPad/.test(navigator.userAgent)), []);

  const run = (toEdit: (text: string, start: number, end: number) => Edit) => {
    const area = areaRef.current;
    if (!area) return;
    applyEdit(area, toEdit(area.value, area.selectionStart, area.selectionEnd));
  };

  const addImages = async (files: File[]) => {
    for (const [i, file] of files.entries()) {
      setStatus(`画像を送っています…（${i + 1} / ${files.length}）`);
      const result = await uploadImage(file);
      if ("message" in result) {
        setStatus(result.message);
        return;
      }
      // 送っているあいだに書き進めた文字を消さないよう、選択範囲の後ろに入れる
      run((text, _start, end) =>
        insertBlock(text, end, end, `![{}](${result.url})`, "画像の説明"),
      );
    }
    setStatus("");
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    const key = e.nativeEvent;
    if (matches(key, imageShortcut, isMac)) {
      e.preventDefault();
      fileRef.current?.click();
      return;
    }
    const command = commands.find(
      ({ shortcut }) => shortcut && matches(key, shortcut, isMac),
    );
    if (!command) return;
    e.preventDefault();
    run((text, start, end) => applyFormat(text, start, end, command.format));
  };

  const onPaste = (e: ClipboardEvent) => {
    const files = [...e.clipboardData.files].filter((file) =>
      file.type.startsWith("image/"),
    );
    if (files.length === 0) return;
    e.preventDefault();
    addImages(files);
  };

  return (
    <div className="editor">
      <div
        role="toolbar"
        aria-label="書式"
        aria-controls={props.id}
        className="editor-tools"
      >
        <button type="button" onClick={() => fileRef.current?.click()}>
          画像 <kbd>{toKeyLabel(imageShortcut, isMac)}</kbd>
        </button>
        {commands.map(({ id, label, shortcut, format }) => (
          <button
            key={id}
            type="button"
            // 押しても本文欄の選択が外れないようにする
            onMouseDown={(e) => e.preventDefault()}
            onClick={() =>
              run((text, start, end) => applyFormat(text, start, end, format))
            }
          >
            {label} {shortcut && <kbd>{toKeyLabel(shortcut, isMac)}</kbd>}
          </button>
        ))}
      </div>
      <input
        ref={fileRef}
        type="file"
        aria-label="挿入する画像"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          addImages([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      <textarea
        {...props}
        ref={areaRef}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
      />
      <output className="meta editor-status">{status}</output>
    </div>
  );
}
