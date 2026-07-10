# Box Web v1.1

Box 是一个 Web 优先的本地工作台：输入一句自然语言请求，运行时在本地 demo 能力里做路由、选择工具、执行，并把过程实时展开成叙事结果流。

这版的重点不是“接了多少真实服务”，而是先把三个基础打稳：

- 单服务、一键本地可用
- 运行时状态诚实可见
- 结果过程可读，而不是只吐最终 JSON

## 这版有什么

- React 前端工作台
- Go 单服务后端
- 本地 demo 技能注册表
- `POST /api/intent/run`
- `POST /api/intent/run-stream`
- 运行时健康检查与断线提示
- 结果台流式叙事面板

## 目录

- `cmd/boxd`: Go 服务入口
- `internal/api`: HTTP API 与流式接口
- `internal/intent`: 意图路由与执行编排
- `internal/demo`: 本地 demo MCP 能力
- `registry/skills.json`: 精选能力注册表
- `web/`: 前端工作台

## 产品模式

这是给“直接用起来”准备的模式。一个命令会先构建前端，再启动 Go 服务，并由 Go 直接托管前端资源。
如果 `8080` 已被占用，启动脚本会自动尝试 `8090`、`8100`、`8180`，并打印实际地址。

```bash
npm install
npm start
```

打开终端输出里打印的地址。默认优先：

```text
http://127.0.0.1:8080
```

如果服务停掉，页面不会再假装自己还能执行；工作台会切到“本地运行时未连接”的状态。

## 开发模式

这是给前端/后端分别调试准备的模式。

后端：

```bash
npm run dev:api
```

前端：

```bash
npm run dev:web
```

前端开发地址：

```text
http://127.0.0.1:5173
```

## 运行时说明

当前版本只做本地 demo，不接真实外部联网能力。

- 默认 `BOX_LLM_PROVIDER=stub`
- 默认 `runtimeMode=local-demo`
- 所有结果都来自本地演示执行链路

这意味着：

- 可以稳定演示路由、工具选择、执行、推荐和流式结果
- 不需要外部密钥才能跑起来
- 不是外部真实世界数据

## API

### `GET /api/health`

返回运行时健康状态。

### `GET /api/skills`

返回精选能力列表。

### `POST /api/intent/run`

返回一次性最终结果，适合 smoke test。

请求体：

```json
{
  "prompt": "给我一份东京两天的城市简报",
  "installedSkillIds": ["web-fetch", "github-research"],
  "locale": "zh-CN"
}
```

### `POST /api/intent/run-stream`

返回流式事件。事件固定包含：

- `type`
- `phase`
- `message`
- `requestId`

并按阶段附带：

- `skill`
- `tool`
- `summary`
- `payload`

## 检查

```bash
npm run lint
npm run test
npm run build
```

## 后续方向

等 Web 版本足够稳定之后，再从这套单服务运行时和工作台壳层继续演进桌面版，而不是反过来先做壳。
