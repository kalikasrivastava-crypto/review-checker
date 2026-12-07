// Lets plain `node` import the project's TypeScript files, which import each other without a file extension.
// Use it at the top of a check script:  import "./ts-resolve.mjs";  then import the files with dynamic import().
import { register } from "node:module";

register(
  "data:text/javascript," +
    encodeURIComponent(`
      export async function resolve(specifier, context, next) {
        try { return await next(specifier, context); }
        catch (err) {
          if (/^\\.{1,2}\\//.test(specifier) && !/\\.[a-z]+$/.test(specifier)) return next(specifier + ".ts", context);
          throw err;
        }
      }`),
  import.meta.url,
);
