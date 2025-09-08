export class TimeUtils {
  /**
   * Парсит строку времени истечения в миллисекунды
   * @param time Строка времени в формате "60s", "30m", "2h", "7d", "1w"
   * @returns Количество миллисекунд
   */
  static parseExpirationTimeToMs(time: string): number {
    const value = parseInt(time);
    const unit = time.slice(-1);

    switch (unit) {
      case 's':
        return value * 1000;
      case 'm':
        return value * 60 * 1000;
      case 'h':
        return value * 60 * 60 * 1000;
      case 'd':
        return value * 24 * 60 * 60 * 1000;
      case 'w':
        return value * 7 * 24 * 60 * 60 * 1000;
      default:
        return 60 * 1000; // По умолчанию 1 минута
    }
  }

  /**
   * Парсит строку времени истечения в дату
   * @param time Строка времени в формате "60s", "30m", "2h", "7d", "1w"
   * @returns Дата истечения
   */
  static parseExpirationTimeToDate(time: string): Date {
    const now = new Date();
    const ms = this.parseExpirationTimeToMs(time);
    return new Date(now.getTime() + ms);
  }
}
