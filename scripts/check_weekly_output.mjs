// check_weekly_output.mjs
// 公開中のサイトを見て、今週（月曜はじまり・日本時間）何も書いていなければ失敗する。
// GitHub Actions が日曜の夜に実行し、失敗すると GitHub から通知が届く。
//
// 使い方: node scripts/check_weekly_output.mjs [URL]

const DAY = 24 * 60 * 60 * 1000;
const toDay = (ms) => Math.floor((ms + 9 * 60 * 60 * 1000) / DAY);
const toWeek = (ms) => Math.floor((toDay(ms) + 3) / 7);

const url = process.argv[2] ?? "https://rmatsuba.com/";
const res = await fetch(url);
if (!res.ok)
  throw new Error(`サイトを開けませんでした: ${url} (${res.status})`);

const last = (await res.text()).match(/data-last-output="([^"]+)"/)?.[1];
if (!last) throw new Error(`最後に書いた日が見つかりませんでした: ${url}`);

const time = Date.parse(last);
if (toWeek(time) >= toWeek(Date.now())) {
  console.log("今週はもう書いています。");
} else {
  const days = toDay(Date.now()) - toDay(time);
  console.log(
    `::error title=今週はまだ何も書いていません::最後に書いてから${days}日。締め切りは日曜の24時です。`,
  );
  process.exitCode = 1;
}
