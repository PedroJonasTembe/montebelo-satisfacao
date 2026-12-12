import {
  pgTable,
  serial,
  integer,
  text,
  boolean,
  timestamp,
  doublePrecision,
  jsonb,
  uniqueIndex,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";

export const areas = pgTable("areas", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  namePt: text("name_pt").notNull(),
  nameEn: text("name_en").notNull(),
  descPt: text("desc_pt").notNull().default(""),
  descEn: text("desc_en").notNull().default(""),
  icon: text("icon").notNull().default("hotel"),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  alertThreshold: doublePrecision("alert_threshold").notNull().default(2),
});

export const questionnaireVersions = pgTable(
  "questionnaire_versions",
  {
    id: serial("id").primaryKey(),
    areaId: integer("area_id")
      .notNull()
      .references(() => areas.id),
    version: integer("version").notNull(),
    status: text("status").notNull().default("PUBLISHED"), // DRAFT | PUBLISHED | ARCHIVED
    publishedAt: timestamp("published_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [uniqueIndex("qv_area_version").on(t.areaId, t.version)],
);

export type ChoiceOption = { value: string; pt: string; en: string };

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  versionId: integer("version_id")
    .notNull()
    .references(() => questionnaireVersions.id),
  key: text("key").notNull(),
  type: text("type").notNull(), // RATING | NPS | TEXT | CHOICE
  textPt: text("text_pt").notNull(),
  textEn: text("text_en").notNull(),
  required: boolean("required").notNull().default(true),
  isOverall: boolean("is_overall").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  options: jsonb("options").$type<ChoiceOption[]>(),
});

export const touchpoints = pgTable("touchpoints", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  active: boolean("active").notNull().default(true),
});

export const responses = pgTable(
  "responses",
  {
    id: serial("id").primaryKey(),
    areaId: integer("area_id")
      .notNull()
      .references(() => areas.id),
    versionId: integer("version_id")
      .notNull()
      .references(() => questionnaireVersions.id),
    touchpointId: integer("touchpoint_id").references(() => touchpoints.id),
    locale: text("locale").notNull(),
    deviceId: text("device_id").notNull(),
    ipHash: text("ip_hash").notNull(),
    durationMs: integer("duration_ms").notNull(),
    suspicious: boolean("suspicious").notNull().default(false),
    ratingAvg: doublePrecision("rating_avg"),
    npsScore: integer("nps_score"),
    isNegative: boolean("is_negative").notNull().default(false),
    contactConsent: boolean("contact_consent").notNull().default(false),
    contactName: text("contact_name"),
    contactEmail: text("contact_email"),
    contactRoom: text("contact_room"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("responses_area_date").on(t.areaId, t.submittedAt),
    index("responses_date").on(t.submittedAt),
    index("responses_device").on(t.deviceId, t.areaId),
  ],
);

export const answers = pgTable(
  "answers",
  {
    id: serial("id").primaryKey(),
    responseId: integer("response_id")
      .notNull()
      .references(() => responses.id, { onDelete: "cascade" }),
    questionId: integer("question_id")
      .notNull()
      .references(() => questions.id),
    questionKey: text("question_key").notNull(),
    rating: integer("rating"),
    nps: integer("nps"),
    choice: text("choice"),
  },
  (t) => [index("answers_key").on(t.questionKey), index("answers_response").on(t.responseId)],
);

export const comments = pgTable("comments", {
  id: serial("id").primaryKey(),
  responseId: integer("response_id")
    .notNull()
    .unique()
    .references(() => responses.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  tone: text("tone").notNull(), // POSITIVE | NEUTRAL | NEGATIVE
  handled: boolean("handled").notNull().default(false),
  handledAt: timestamp("handled_at", { withTimezone: true }),
  internalNote: text("internal_note"),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull(), // ADMIN | DIRECTOR | AREA_MANAGER
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const userAreas = pgTable(
  "user_areas",
  {
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    areaId: integer("area_id")
      .notNull()
      .references(() => areas.id),
  },
  (t) => [primaryKey({ columns: [t.userId, t.areaId] })],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
});
