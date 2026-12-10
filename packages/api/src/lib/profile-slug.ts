import slugify from "slugify";

export const profileSlugBase = (name: string) =>
  slugify(name, { lower: true, strict: true }).slice(0, 90).replace(/-+$/, "");
