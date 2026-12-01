export class TitleSearch {
  private readonly locale: string;
  private readonly query: string;

  constructor(input: string, locale: string) {
    this.locale = locale;
    this.query = this.normalize(input.trim());
  }

  get active() {
    return this.query.length > 0;
  }

  matches(title: string) {
    return this.normalize(title).includes(this.query);
  }

  private normalize(text: string) {
    return text.normalize('NFC').toLocaleLowerCase(this.locale);
  }
}
