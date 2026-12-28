import { safeUrl } from "../validation/schema";
export interface RecapAdapter {
  name: string;
  support: "screenshot/manual" | "bookmark";
  validateLink: (url: string) => string;
}
export const universalAdapter: RecapAdapter = {
  name: "Any app",
  support: "screenshot/manual",
  validateLink: (url) => safeUrl.parse(url),
};
