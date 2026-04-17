# Vercel 构建风险排查记录

本文档记录对本项目进行的一次针对性排查，目标是对照另一相似项目曾出现的 Vercel 部署问题，逐项确认本项目是否存在同类潜在构建错误，并记录修复结果。

## 排查范围

本次重点对照以下风险类型：

1. `next.config.ts` 触发 TypeScript 转译依赖
2. `.babelrc` 和 `react-dev-inspector` 进入生产构建链路
3. `@tailwindcss/postcss` / `tailwindcss` 仅放在 `devDependencies`
4. `@types/react` / `@types/react-dom` / `@types/node` 仅放在 `devDependencies`
5. `@types/pg` 仅放在 `devDependencies`
6. `strict: true` 下的 `implicit any`
7. `tsup` 在 Vercel 环境下仍然执行，或通过不稳定方式调用

## 结论摘要

本项目在排查前，确实存在多项与目标问题相同的潜在风险，主要集中在：

- `next.config.ts` 仍在使用
- `.babelrc` 仍启用了 `@react-dev-inspector/babel-plugin`
- `src/app/layout.tsx` 仍在生产代码中引用 `react-dev-inspector`
- Tailwind/PostCSS、TypeScript 及类型包仍留在 `devDependencies`
- `scripts/build.sh` 会在所有环境下执行 `pnpm tsup`

这些问题现已修复。

## 逐项排查结果

### 1. `Failed to transpile next.config.ts`

排查结果：存在潜在风险，已修复。

排查前状态：

- 项目使用 `next.config.ts`
- 如果云构建环境没有安装 `typescript`，Next.js 在处理配置文件时可能直接失败

修复动作：

- 删除 `next.config.ts`
- 新增 `next.config.mjs`

当前结果：

- 当前配置文件为 `next.config.mjs`
- 不再依赖 Next.js 在构建阶段转译 TS 配置文件

### 2. `Cannot find module @react-dev-inspector/babel-plugin`

排查结果：存在潜在风险，已修复。

排查前状态：

- 仓库根目录存在 `.babelrc`
- `.babelrc` 中启用了 `@react-dev-inspector/babel-plugin`
- `src/app/layout.tsx` 中直接引用了 `react-dev-inspector`

修复动作：

- 删除 `.babelrc`
- 移除 `src/app/layout.tsx` 中 `react-dev-inspector` 的 import 和运行时代码
- 从 `package.json` 中移除：
  - `@react-dev-inspector/babel-plugin`
  - `@react-dev-inspector/middleware`
  - `react-dev-inspector`

当前结果：

- 代码仓库中已无 `react-dev-inspector` 相关引用

### 3. `Cannot find module @tailwindcss/postcss`

排查结果：存在潜在风险，已修复。

排查前状态：

- `postcss.config.mjs` 显式使用了 `@tailwindcss/postcss`
- `@tailwindcss/postcss` 和 `tailwindcss` 原本都在 `devDependencies`

修复动作：

- 将 `@tailwindcss/postcss` 移到 `dependencies`
- 将 `tailwindcss` 移到 `dependencies`

当前结果：

- Tailwind 4 构建链路所需依赖已在生产依赖中

### 4. 缺少 `@types/react`、`@types/node`

排查结果：存在潜在风险，已修复。

排查前状态：

- `@types/node`
- `@types/react`
- `@types/react-dom`

均在 `devDependencies`

修复动作：

- 将上述 3 个类型包移动到 `dependencies`

当前结果：

- Next.js build 所需基础类型包已在生产依赖中

### 5. `Could not find a declaration file for module pg`

排查结果：存在潜在风险，已修复。

排查前状态：

- 项目依赖中包含 `pg`
- `@types/pg` 原本在 `devDependencies`

虽然本项目当前源码中没有直接发现 `import 'pg'` 的实际使用点，但为了避免后续服务端代码或构建类型检查踩中同类问题，仍按构建硬依赖处理。

修复动作：

- 将 `@types/pg` 移到 `dependencies`

当前结果：

- 即便后续构建阶段触发 `pg` 相关类型检查，也不会因为缺少类型包失败

### 6. `implicit any`

排查结果：当前未发现同类问题，无需修复。

排查方式：

- 检查了当前 `src/` 下的主要页面、API 路由和数据定义
- 结合 `tsconfig.json` 中 `strict: true` 的设置进行了完整构建验证

当前结果：

- 本次未发现与示例中类似的 `map((item) => ...)`、`map((record) => ...)` 导致的 `implicit any` 报错

### 7. `tsup` 阶段找不到 `typescript`

排查结果：存在潜在风险，已修复。

排查前状态：

- `scripts/build.sh` 在所有环境下都会执行 `pnpm tsup src/server.ts ...`
- Vercel 部署 Next.js 时通常不需要额外打包自定义 Node server
- 原脚本没有区分 Vercel 环境
- 原脚本使用 `pnpm tsup`，虽然比 `npx` 稳，但在 Vercel 上仍然没有必要执行该步骤

修复动作：

- 在 `scripts/build.sh` 中加入 Vercel 环境判断
- 当 `VERCEL=1` 时跳过 `tsup`
- 非 Vercel 环境改为显式使用 `pnpm exec tsup`

当前逻辑：

```bash
if [[ "${VERCEL:-}" == "1" ]]; then
  echo "Vercel environment detected, skipping custom server bundle."
else
  pnpm exec tsup src/server.ts ...
fi
```

## 本次实际修改清单

- 删除 `.babelrc`
- 删除 `next.config.ts`
- 新增 `next.config.mjs`
- 移除 `src/app/layout.tsx` 中的 `react-dev-inspector`
- 将以下包移到 `dependencies`
  - `typescript`
  - `tailwindcss`
  - `@tailwindcss/postcss`
  - `@types/react`
  - `@types/react-dom`
  - `@types/node`
  - `@types/pg`
- 从 `package.json` 中移除 `react-dev-inspector` 相关依赖
- 修改 `scripts/build.sh`
  - Vercel 环境跳过 `tsup`
  - 非 Vercel 环境使用 `pnpm exec tsup`

## 验证结果

本次实际执行过以下验证：

### 常规完整构建

执行命令：

```bash
rm -rf .next tsconfig.tsbuildinfo
pnpm build
```

结果：

- 构建成功
- Next.js 构建成功
- TypeScript 检查通过
- 本地 `tsup` 打包成功

### Vercel 风格验证

执行命令：

```bash
rm -rf .next tsconfig.tsbuildinfo
VERCEL=1 PNPM_PRODUCTION=true pnpm build
```

结果：

- 构建成功
- Next.js 构建成功
- TypeScript 检查通过
- 正确跳过 `tsup`

说明：

- 这一步主要用于模拟“生产依赖模式 + Vercel 环境变量”的构建路径
- 能够覆盖本次最核心的依赖分布风险

## 最终结论

本项目在排查前，确实存在与目标项目相同的多项 Vercel 构建隐患；这些问题目前都已处理完毕。

截至本次排查结束：

- 未发现残留的 `react-dev-inspector` 生产构建风险
- 未发现 `next.config.ts` 转译风险
- 未发现 Tailwind/PostCSS 构建依赖仍停留在 `devDependencies` 的问题
- 未发现基础类型包仍停留在 `devDependencies` 的问题
- 未发现当前代码中的 `implicit any` 构建错误
- 已确保 Vercel 环境下不会再执行额外的 `tsup` 打包步骤

后续如果再遇到类似问题，建议优先复查：

1. `package.json` 中构建期依赖是否被放回了 `devDependencies`
2. 是否又引入了只适合本地开发的 Babel 插件或 Inspector
3. `scripts/build.sh` 是否被改回在 Vercel 上执行额外的 Node bundling
