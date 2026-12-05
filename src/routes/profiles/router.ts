import { static as expressStatic, Router } from "express";
import { join as pathJoin } from "path";
import Joi from "joi";
import argon2 from "argon2";
import { authJwt, OnDenied } from "../../middleware/auth.ts";
import { validateJson } from "../../middleware/jsonValidator.ts";
import { prisma, enums } from "../../db.ts";
import type { JwtPayload } from "jsonwebtoken";
import { createToken } from "../../utils/jwt.ts";
import config from "../../express.config.ts";
import { clearAuthCookie, setAuthCookie } from "../../utils/authCookie.ts";

const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, "html");
const css = pathJoin(__dirname, "css");
const js = pathJoin(__dirname, "js");

const profilesRouter = Router();
profilesRouter.use("/css", expressStatic(css));
profilesRouter.use("/js", expressStatic(js));

profilesRouter.get(
  "/me",
  authJwt(OnDenied.Redirect, {}, "/profiles/login"),
  async (req, res) => {
    const userId = (res.locals.jwtPayload as JwtPayload).sub;
    const userInDb = await prisma.user.findUnique({
      where: {
        id: userId!,
      },
    });

    if (!userInDb) {
      return res.redirect("/404");
    }

    return res.render(pathJoin(html, "index.pug"), {
      title: "My Profile",
      profile: {
        username: userInDb.username,
        email: userInDb.email,
        bio: userInDb.bio,
        isOwn: true,
      },
    });
  },
);

profilesRouter.get("/:userId", async (req, res) => {
  const userId = req.params["userId"] as string;
  const userInDb = await prisma.user.findUnique({
    where: {
      id: userId!,
    },
  });

  if (!userInDb) {
    return res.redirect("/404");
  }

  return res.render(pathJoin(html, "index.pug"), {
    title: "My Profile",
    profile: {
      username: userInDb.username,
      email: userInDb.email,
      bio: userInDb.bio,
      isOwn: false,
    },
  });
});

type UserBase = {
  username: string;
  password: string;
};

type UserType = UserBase & {
  email: string;
  "g-recaptcha-response": string;
};

const userSchema = Joi.object<UserType>({
  username: Joi.string().min(8).alphanum().max(30).required(),
  password: Joi.string().min(8).max(128).required(),
  email: Joi.string()
    .email({ minDomainSegments: 2 })
    .min(6)
    .max(254)
    .required(),
  "g-recaptcha-response": Joi.string().trim().required().messages({
    "string.empty": "Please complete the reCAPTCHA challenge.",
    "any.required": "reCAPTCHA token is missing.",
  }),
});

profilesRouter.post(
  "/register",
  validateJson(userSchema, 400),
  async (req, res) => {
    if (res.locals.jwtPayload) {
      return res.redirect("/");
    }

    const { username, password, email }: UserType = res.locals.value;
    const recaptchaToken: string = res.locals.value["g-recaptcha-response"];

    const verifyBody = new URLSearchParams({
      secret: res.locals.captcha.siteSecret ?? "",
      response: recaptchaToken,
    });
    if (req.ip) {
      verifyBody.set("remoteip", req.ip);
    }

    let verification: { success?: boolean };
    try {
      const response = await fetch(
        "https://www.google.com/recaptcha/api/siteverify",
        { method: "POST", body: verifyBody },
      );
      verification = await response.json();
    } catch (error) {
      console.error("reCAPTCHA Verification Error:", error);
      return res
        .status(500)
        .json({ message: "Internal server error during verification." });
    }

    if (verification?.success !== true) {
      return res
        .status(400)
        .json({ message: "reCAPTCHA verification failed. Bot detected." });
    }

    const usernameInDb = await prisma.user.findUnique({
      where: {
        username,
      },
    });
    if (usernameInDb) {
      return res.status(400).json({ message: "Username already used" });
    }

    const emailInDb = await prisma.user.findUnique({
      where: {
        email,
      },
    });
    if (emailInDb) {
      return res.status(400).json({ message: "Email already used" });
    }

    const passwordhash = await argon2.hash(password);

    const user = await prisma.user.create({
      data: {
        username,
        passwordhash,
        email,
        state: enums.UserState.NEUTRAL,
        role: enums.Role.USER,
      },
    });

    setAuthCookie(
      res,
      await createToken(user.id, user.role, config.authDuration),
    );
    return res.redirect("/");
  },
);

const userLoginSchema = Joi.object<UserBase>({
  username: Joi.alternatives()
    .try(
      Joi.string().min(8).alphanum().max(30),
      Joi.string().email({ minDomainSegments: 2 }).min(6).max(254).required(),
    )
    .required(),
  password: Joi.string().min(8).max(128).required(),
});

profilesRouter.post(
  "/login",
  validateJson(userLoginSchema, 400),
  async (req, res) => {
    if (res.locals.jwtPayload) {
      return res.redirect("/");
    }

    const { username, password }: UserBase = res.locals.value;
    const isEmail = username.includes("@");
    const usernameInDb = await prisma.user.findUnique({
      where: isEmail
        ? {
            email: username,
          }
        : {
            username,
          },
    });

    await argon2.verify(
      "$argon2id$v=19$m=65536,p=4,t=3$ERDmVH4yGnJRvwKQEDKN/A$D5ZUiNpgwc/ABRLvcZxUU6C/ukVr/OSYJXE/hinjKGM",
      "hello",
    );

    if (
      !usernameInDb ||
      !(await argon2.verify(usernameInDb.passwordhash, password))
    ) {
      return res
        .status(401)
        .json({ message: "Incorrect Username or Password" });
    }

    setAuthCookie(
      res,
      await createToken(
        usernameInDb.id,
        usernameInDb.role,
        config.authDuration,
      ),
    );
    return res.redirect("/");
  },
);

profilesRouter.get(
  "/logout",
  authJwt(OnDenied.Redirect, {}, "/profiles/login"),
  (req, res) => {
    clearAuthCookie(res);
    res.redirect("/");
  },
);

type ProfileType = {
  bio: string;
};

const profileSchema = Joi.object<ProfileType>({
  bio: Joi.string().max(255),
});

profilesRouter.post(
  "/me/edit",
  authJwt(OnDenied.Redirect, {}, "/profiles/login"),
  validateJson(profileSchema, 400),
  async (req, res) => {
    const { bio }: ProfileType = res.locals.value;
    const userId = (res.locals.jwtPayload as JwtPayload).sub;
    await prisma.user.update({
      where: {
        id: userId!,
      },
      data: {
        bio,
      },
    });
    return res.status(200).json({ profile: { bio } });
  },
);

export { profilesRouter as default };
