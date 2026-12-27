/** 記事の幅（660px）を高精細の画面で見ても粗くならない大きさ */
const MAX_SIDE = 1600;

/**
 * 画像を縮めて送る形にする。描き直すことで、写真に入っている撮影場所などの
 * 情報も消える。動く GIF だけは、止まってしまうのでそのまま送る。
 */
async function shrink(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // 図や画面の写しは、文字がにじまない PNG のままにする
  const type = file.type === "image/png" ? "image/png" : "image/jpeg";
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("変換に失敗"))),
      type,
      0.85,
    ),
  );
}

/** 画像を /api/images（functions/api/images.ts）へ送り、置かれた URL を返す */
export async function uploadImage(
  file: File,
): Promise<{ url: string } | { message: string }> {
  let blob: Blob;
  try {
    blob = await shrink(file);
  } catch {
    return { message: "この画像は読み込めませんでした。" };
  }
  let res: Response;
  try {
    res = await fetch("/api/images", {
      method: "POST",
      headers: { "content-type": blob.type },
      body: blob,
      redirect: "manual",
    });
  } catch {
    return { message: "通信が途切れて、画像を送れませんでした。" };
  }
  if (res.type === "opaqueredirect") {
    return {
      message:
        "ログインが切れています。このページを開き直してログインしてください。書いた内容は残っています。",
    };
  }
  const body = await res.json().catch(() => null);
  if (res.ok && typeof body?.url === "string") return { url: body.url };
  return {
    message: body?.message ?? `画像を送れませんでした（${res.status}）。`,
  };
}
