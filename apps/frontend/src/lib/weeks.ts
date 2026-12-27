const DAY = 24 * 60 * 60 * 1000;
const JST = 9 * 60 * 60 * 1000;

type Dated = { publishedAt: string };

/** 日本時間での日の通し番号 */
const toDay = (ms: number) => Math.floor((ms + JST) / DAY);
/** 月曜始まりの週の通し番号（1970年1月1日は木曜） */
const dayToWeek = (day: number) => Math.floor((day + 3) / 7);
/** 月（2026-06 の形）の1日の通し番号 */
const monthToDay = (month: string) => Date.parse(`${month}-01`) / DAY;

export function shiftMonth(month: string, by: number): string {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + by)).toISOString().slice(0, 7);
}

/** 1か月分を日ごとに分ける。blanks は1日の前に空ける曜日の数（月曜始まり） */
export function toMonthDays<T extends Dated>(items: T[], month: string) {
  const first = monthToDay(month);
  const length = monthToDay(shiftMonth(month, 1)) - first;
  return {
    blanks: (first + 3) % 7,
    days: Array.from({ length }, (_, i) => ({
      date: i + 1,
      items: items.filter(
        (item) => toDay(Date.parse(item.publishedAt)) === first + i,
      ),
    })),
  };
}

export type OutputSummary = {
  /** 今週書いた数 */
  thisWeek: number;
  /** 今週まで（今週が未提出なら先週まで）続けて書いた週の数 */
  streak: number;
  daysSinceLast: number;
};

/** 週に1つ書く約束を守れているかを数える。1つも書いていなければ null */
export function toOutputSummary(
  items: Dated[],
  now: number,
): OutputSummary | null {
  if (items.length === 0) return null;

  const days = items.map((item) => toDay(Date.parse(item.publishedAt)));
  const today = toDay(now);
  const current = dayToWeek(today);
  const written = new Set(days.map(dayToWeek));

  let streak = 0;
  let week = written.has(current) ? current : current - 1;
  while (written.has(week)) {
    streak++;
    week--;
  }

  return {
    thisWeek: days.filter((day) => dayToWeek(day) === current).length,
    streak,
    daysSinceLast: today - Math.max(...days),
  };
}
