# 纸片人男友数据库设计

## 文档目的

基于当前产品 SPEC 和现有代码，整理一份适合本项目的数据库设计方案，明确：

- 需要存哪些数据
- 推荐建哪些表
- 每张表的字段职责是什么
- 哪些是首期必须做的，哪些可以后续再补

说明：

- `spec.md` 中原本写了“不做持久化存储”，但当前需求已经明确要建立数据库，因此本方案按“产品进入可持续迭代阶段”来设计。
- 当前需求已经明确包含注册、登录，以及按用户分别持久化聊天记录，因此用户体系不是可选项，而是核心基础设施。
- 当前需求已经明确取消“系统自动发送初始欢迎语”，后续由用户主动发送第一条消息开启会话。
- 当前项目已经有 `drizzle-orm`、`pg`、`@supabase/supabase-js` 依赖，建议底层按 `Postgres` 设计。

## 一、当前产品需要被存储的核心数据

从当前确认后的产品流程看，数据库主要需要承接 5 类数据：

1. 用户数据
2. AI 男友角色数据
3. 会话数据
4. 聊天消息数据
5. AI 生成图片数据

对应到当前目标业务流程：

- 用户注册或登录
- 首页选择某个男友
- 进入聊天页
- 用户主动发送第一条消息
- 用户发送消息
- AI 流式回复
- 某些回复触发配图
- 图片上传到 R2，返回永久 URL

所以数据库最小闭环必须支持：

- 识别“是谁”在聊
- 识别“和哪个男友”在聊
- 识别“这是一段什么会话”
- 记录“每一条消息”
- 记录“这张图是谁、在哪条消息里生成的”
- 支持按用户维度查询自己的全部聊天历史

## 二、推荐的建表方案

推荐分两层来做：

- 首期必做表：保证聊天历史、图片、角色可以持久化
- 二期可选表：做风控、埋点、用户偏好、订阅等增强能力

## 三、首期必做表

### 1. `users`

用途：存储用户身份。由于当前已经明确要做注册、登录功能，这张表属于必做核心表。

推荐字段：

| 字段名 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `uuid` | 主键 |
| `auth_user_id` | `text` | 第三方登录或 Supabase Auth 用户 ID，建议唯一 |
| `email` | `text` | 邮箱，建议唯一 |
| `nickname` | `text` | 用户昵称，可为空 |
| `avatar_url` | `text` | 用户头像，可为空 |
| `status` | `text` | 用户状态，如 `active` / `disabled` |
| `created_at` | `timestamptz` | 创建时间 |
| `updated_at` | `timestamptz` | 更新时间 |
| `last_active_at` | `timestamptz` | 最近活跃时间 |

设计建议：

- 如果使用 Supabase Auth，建议把认证主身份放到 `auth_user_id`，业务扩展字段放在本表。
- `email`、`auth_user_id` 建议加唯一约束。

### 2. `boyfriend_profiles`

用途：存储 AI 男友角色档案。你当前的男友信息写在 `src/lib/boyfriends.ts` 里，后续如果想让运营改人设、改头像、改系统 Prompt，不应该每次都发版，适合改成数据库存储。

推荐字段：

| 字段名 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `text` | 主键，建议沿用 `cool` / `warm` / `puppy` / `bossy` |
| `name` | `text` | 角色名 |
| `age` | `integer` | 年龄 |
| `style` | `text` | 风格标签，如高冷、暖男、小奶狗、霸道 |
| `description` | `text` | 对外展示描述 |
| `traits` | `jsonb` | 性格标签数组 |
| `avatar_url` | `text` | 角色头像 |
| `system_prompt` | `text` | 系统 Prompt |
| `is_active` | `boolean` | 是否启用 |
| `sort_order` | `integer` | 首页排序 |
| `created_at` | `timestamptz` | 创建时间 |
| `updated_at` | `timestamptz` | 更新时间 |

设计建议：

- 首批 4 个男友可以先做 seed 数据初始化。
- `traits` 用 `jsonb` 即可，不必单独拆一张标签表。
- 由于产品已确认取消“默认初始聊天消息”，`greeting` 不再是必须字段；如果以后还想在选角页展示一句角色文案，可以另存为展示文案，但不应自动写入 `messages`。

### 3. `conversations`

用途：存储一段完整聊天会话。一个用户和一个男友可以有多段会话，比如“第一次聊天”“昨晚聊天”“新开话题”。

推荐字段：

| 字段名 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `uuid` | 主键 |
| `user_id` | `uuid` | 关联 `users.id` |
| `boyfriend_id` | `text` | 关联 `boyfriend_profiles.id` |
| `title` | `text` | 会话标题，可为空 |
| `summary` | `text` | 会话摘要，可为空 |
| `status` | `text` | 会话状态，如 `active` / `archived` |
| `message_count` | `integer` | 消息总数，便于快速展示 |
| `started_by_user_message_id` | `uuid` | 该会话第一条用户消息 ID，可为空 |
| `last_message_at` | `timestamptz` | 最近消息时间 |
| `created_at` | `timestamptz` | 创建时间 |
| `updated_at` | `timestamptz` | 更新时间 |

设计建议：

- 聊天列表页通常会按 `last_message_at desc` 排序，因此这个字段很有必要。
- `summary` 可以以后做会话压缩记忆时再填。
- 会话应在“用户发出第一条消息”时创建，而不是进入聊天页时就创建空会话。

### 4. `messages`

用途：存储每一条聊天消息，是整个系统最核心的表。

推荐字段：

| 字段名 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `uuid` | 主键 |
| `conversation_id` | `uuid` | 关联 `conversations.id` |
| `role` | `text` | 消息角色，如 `user` / `assistant` / `system` |
| `content` | `text` | 消息正文 |
| `message_type` | `text` | 消息类型，如 `text` / `image` / `mixed` |
| `image_url` | `text` | 图片永久地址，可为空 |
| `reply_to_message_id` | `uuid` | 回复哪条消息，可为空 |
| `sequence` | `integer` | 会话内顺序号 |
| `model_name` | `text` | 生成该消息的模型名，可为空 |
| `generation_status` | `text` | 生成状态，如 `completed` / `failed` / `streaming` |
| `metadata` | `jsonb` | 额外信息，如 token、耗时、前端埋点等 |
| `created_at` | `timestamptz` | 创建时间 |

设计建议：

- 当前前端消息对象里已有 `role`、`content`、`imageUrl`、`timestamp`，和这张表是天然对应的。
- 首期完全可以只落最终生成完成的消息，不一定要把流式中间态落库。
- `sequence` 建议保留，拉会话时用它排序会更稳。
- 由于不再有系统预置欢迎语，正常情况下每个会话的第一条 `messages.role` 应该是 `user`。

### 5. `generated_images`

用途：存储 AI 生成图片的详细记录。虽然 `messages.image_url` 已经能满足展示，但单独建表会让后续排查、统计、重生成都方便很多。

推荐字段：

| 字段名 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `uuid` | 主键 |
| `user_id` | `uuid` | 关联 `users.id` |
| `conversation_id` | `uuid` | 关联 `conversations.id` |
| `message_id` | `uuid` | 关联 `messages.id` |
| `boyfriend_id` | `text` | 关联 `boyfriend_profiles.id` |
| `prompt` | `text` | 最终用于生成图片的 prompt |
| `source_model` | `text` | 图片模型名 |
| `temp_image_url` | `text` | AI 平台返回的临时链接，可为空 |
| `r2_file_key` | `text` | R2 对象 key，如 `images/xxx.png` |
| `image_url` | `text` | R2 永久公开地址 |
| `mime_type` | `text` | 图片类型，如 `image/png` |
| `width` | `integer` | 图片宽度，可为空 |
| `height` | `integer` | 图片高度，可为空 |
| `status` | `text` | 状态，如 `success` / `failed` |
| `error_message` | `text` | 失败原因，可为空 |
| `created_at` | `timestamptz` | 创建时间 |

设计建议：

- 如果以后想做“我的相册”“重新生成”“图片生成失败排查”，这张表会非常有用。
- `message_id` 可以加唯一约束，表示一条 AI 消息最多挂一张主图。

## 四、二期可选表

### 6. `user_preferences`

用途：存储用户偏好，让聊天更“懂你”。

可存内容：

- 用户喜欢的男友类型
- 对称呼的偏好
- 禁忌话题
- 回复长度偏好
- 是否允许主动发图

推荐字段：

| 字段名 | 类型 | 说明 |
| --- | --- | --- |
| `user_id` | `uuid` | 主键，同时关联 `users.id` |
| `preferred_boyfriend_style` | `text` | 偏好的男友风格 |
| `preferred_addressing` | `text` | 希望被如何称呼 |
| `forbidden_topics` | `jsonb` | 禁忌话题 |
| `reply_style` | `text` | 喜欢短句、温柔、直接等 |
| `allow_proactive_images` | `boolean` | 是否允许 AI 主动发图 |
| `created_at` | `timestamptz` | 创建时间 |
| `updated_at` | `timestamptz` | 更新时间 |

### 7. `content_moderation_logs`

用途：记录安全审核结果。因为你的产品明确“不支持 NSFW 内容”，这张表很适合后续上线时补上。

推荐字段：

| 字段名 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `uuid` | 主键 |
| `user_id` | `uuid` | 关联 `users.id` |
| `conversation_id` | `uuid` | 关联 `conversations.id` |
| `message_id` | `uuid` | 关联 `messages.id`，可为空 |
| `content_type` | `text` | `text` 或 `image_prompt` |
| `original_content` | `text` | 原始内容 |
| `risk_level` | `text` | 风险等级 |
| `risk_reason` | `text` | 命中原因 |
| `action` | `text` | 处理动作，如 `allow` / `block` / `review` |
| `created_at` | `timestamptz` | 创建时间 |

### 8. `usage_events`

用途：记录埋点和运营数据，方便看产品表现。

可存内容：

- 进入首页
- 选择了哪个男友
- 发出了多少条消息
- 触发了多少次图片生成
- 哪种角色最受欢迎

推荐字段：

| 字段名 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `uuid` | 主键 |
| `user_id` | `uuid` | 关联 `users.id`，可为空 |
| `conversation_id` | `uuid` | 关联 `conversations.id`，可为空 |
| `event_name` | `text` | 事件名 |
| `event_payload` | `jsonb` | 事件详情 |
| `created_at` | `timestamptz` | 创建时间 |

## 五、推荐的表关系

核心关系如下：

- 一个 `user` 可以有多条 `conversations`
- 一个 `boyfriend_profile` 可以关联多条 `conversations`
- 一条 `conversation` 可以有多条 `messages`
- 一条 `message` 可以关联零条或一条主图片记录
- 一条 `conversation` 可以产生多条 `generated_images`

可以理解为：

`users -> conversations -> messages -> generated_images`

同时：

`boyfriend_profiles -> conversations`

## 六、首期最小可落地版本

如果你希望先尽快把数据库接起来，建议第一版只做下面 5 张表：

1. `users`
2. `boyfriend_profiles`
3. `conversations`
4. `messages`
5. `generated_images`

这已经足够支持：

- 用户注册、登录
- 选择男友
- 持久化聊天记录
- 持久化 AI 发图记录
- 后续补“历史会话列表”“我的图片”“继续聊天”

## 七、字段设计上的几个建议

### 1. 主键统一使用 `uuid`

好处：

- 前后端生成都方便
- 未来分布式场景更稳
- 不容易暴露业务规模

### 2. 时间统一使用 `timestamptz`

好处：

- 便于处理时区
- 适合以后做国际化或多地区部署

### 3. 标签和附加信息优先用 `jsonb`

适合这些场景：

- `traits`
- `metadata`
- `forbidden_topics`
- `event_payload`

这样首期更灵活，避免过早拆太多表。

### 4. 高频查询字段要加索引

建议优先加索引的字段：

- `users.auth_user_id`
- `users.email`
- `conversations.user_id`
- `conversations.boyfriend_id`
- `conversations.last_message_at`
- `messages.conversation_id`
- `messages.sequence`
- `generated_images.user_id`
- `generated_images.message_id`
- `generated_images.created_at`

## 八、推荐的实现顺序

建议按下面顺序落地：

1. 先接入注册、登录体系，并建立 `users`
2. 建 `boyfriend_profiles`，把 `src/lib/boyfriends.ts` 的静态配置迁过去
3. 建 `conversations`
4. 建 `messages`
5. 建 `generated_images`
6. 改聊天页逻辑，移除默认欢迎消息，改成用户第一条消息时创建会话
7. 再把 `/api/chat` 和 `/api/generate-image` 改成写库

## 九、总结

这个产品最重要的数据库对象，本质上只有 5 个：

- 用户
- 男友角色
- 会话
- 消息
- 图片

如果你希望控制复杂度，第一版就按这 5 张表做，已经足够支撑一个带注册登录、按用户持久化聊天记录的 MVP。

如果后续要继续增强产品，再补：

- 用户偏好
- 内容审核日志
- 埋点事件

## 十、建议的文档结论

一句话版：

这个项目首期数据库建议至少包含 `users`、`boyfriend_profiles`、`conversations`、`messages`、`generated_images` 五张核心表，其中 `users`、`messages`、`generated_images` 是最关键的数据资产；同时会话应由用户第一条消息触发创建，而不是由系统预置欢迎语开启。
