import { sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    authUserId: text('auth_user_id'),
    email: text('email'),
    passwordHash: text('password_hash').notNull(),
    nickname: text('nickname'),
    avatarUrl: text('avatar_url'),
    status: text('status').notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    lastActiveAt: timestamp('last_active_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    authUserIdUniqueIdx: uniqueIndex('users_auth_user_id_unique_idx').on(table.authUserId),
    emailUniqueIdx: uniqueIndex('users_email_unique_idx').on(table.email),
  })
);

export const boyfriendProfiles = pgTable('boyfriend_profiles', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  age: integer('age').notNull(),
  style: text('style').notNull(),
  description: text('description').notNull(),
  traits: jsonb('traits').$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  avatarUrl: text('avatar_url').notNull(),
  systemPrompt: text('system_prompt').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const conversations = pgTable(
  'conversations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    boyfriendId: text('boyfriend_id')
      .notNull()
      .references(() => boyfriendProfiles.id, { onDelete: 'restrict' }),
    title: text('title'),
    summary: text('summary'),
    status: text('status').notNull().default('active'),
    messageCount: integer('message_count').notNull().default(0),
    startedByUserMessageId: uuid('started_by_user_message_id'),
    lastMessageAt: timestamp('last_message_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userIdx: index('conversations_user_id_idx').on(table.userId),
    boyfriendIdx: index('conversations_boyfriend_id_idx').on(table.boyfriendId),
    lastMessageIdx: index('conversations_last_message_at_idx').on(table.lastMessageAt),
  })
);

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    role: text('role').notNull(),
    content: text('content').notNull(),
    messageType: text('message_type').notNull().default('text'),
    imageUrl: text('image_url'),
    replyToMessageId: uuid('reply_to_message_id'),
    sequence: integer('sequence').notNull(),
    modelName: text('model_name'),
    generationStatus: text('generation_status').notNull().default('completed'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    conversationIdx: index('messages_conversation_id_idx').on(table.conversationId),
    conversationSequenceIdx: uniqueIndex('messages_conversation_sequence_unique_idx').on(
      table.conversationId,
      table.sequence
    ),
  })
);

export const generatedImages = pgTable(
  'generated_images',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    messageId: uuid('message_id')
      .notNull()
      .references(() => messages.id, { onDelete: 'cascade' }),
    boyfriendId: text('boyfriend_id')
      .notNull()
      .references(() => boyfriendProfiles.id, { onDelete: 'restrict' }),
    prompt: text('prompt').notNull(),
    sourceModel: text('source_model'),
    tempImageUrl: text('temp_image_url'),
    r2FileKey: text('r2_file_key').notNull(),
    imageUrl: text('image_url').notNull(),
    mimeType: text('mime_type').notNull(),
    width: integer('width'),
    height: integer('height'),
    status: text('status').notNull().default('success'),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userIdx: index('generated_images_user_id_idx').on(table.userId),
    messageUniqueIdx: uniqueIndex('generated_images_message_id_unique_idx').on(table.messageId),
    createdAtIdx: index('generated_images_created_at_idx').on(table.createdAt),
  })
);
