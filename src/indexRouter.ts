import { static as expressStatic, Router } from "express";
import { join as pathJoin } from "path";
import {
  notFound,
  internalError,
  invalidJson,
  rejectArrayParams,
} from "./middleware/errorHandlers.ts";
import { getJwt } from "./middleware/auth.ts";
import recaptcha from "./middleware/recaptcha.ts";

import postsRouter from "./routes/posts/router.ts";
import loginRouter from "./routes/login/router.ts";
import registerRouter from "./routes/register/router.ts";
import contactRouter from "./routes/contact/router.ts";
import aboutRouter from "./routes/about/router.ts";
import homeRouter from "./routes/home/router.ts";
import adminRouter from "./routes/adminPanel/router.ts";
import mediaRouter from "./routes/media/router.ts";
import profilesRouter from "./routes/profiles/router.ts";

const __dirname = import.meta.dirname;
const globalDir = pathJoin(__dirname, "routes", "global");
const publicDir = pathJoin(globalDir, "public");

const indexRouter = Router();

indexRouter.use(rejectArrayParams);
indexRouter.use(getJwt);
indexRouter.use(recaptcha);
indexRouter.use("/", homeRouter);
indexRouter.use("/public", expressStatic(publicDir));
indexRouter.use("/posts", postsRouter);
indexRouter.use("/login", loginRouter);
indexRouter.use("/register", registerRouter);
indexRouter.use("/contact", contactRouter);
indexRouter.use("/about-blug", aboutRouter);
indexRouter.use("/profiles", profilesRouter);
indexRouter.use("/admin", adminRouter);
indexRouter.use("/media", mediaRouter);

indexRouter.use(internalError);
indexRouter.use(notFound);
indexRouter.use(invalidJson);

export default indexRouter;
