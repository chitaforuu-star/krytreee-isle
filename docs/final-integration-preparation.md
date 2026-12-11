# Final Integration Preparation — 2026-12-10

## 已实施

- 用户确认前台人工13项验收完成。海螺小号 KRY-PFS-TRIPLET 已接入独立原图 `/products/v2/shell-triplet-main.png`，SKU / Variant ID / 19.90价格不变。
- 八款商品、十五个 SKU 均有目录与素材资格；正式收款资格仍为零。全局正式结账保持关闭，没有改现用 `.env.local`。
- 已更新目录、图片映射、计划与阻塞清单，不再要求小号联系表确认。
- `.env.sandbox.example` 无真实凭据；配置校验、独立工作副本启动、离线迁移打包、测试 SQL 验证与真实 PostgREST 探测脚本已准备。
- Preview 拒绝 Live；已知生产凭据/数据库复用被拦截。平台账户与陌生凭据归属仍须人工确认。
- 生产只读 SQL 已准备，增加策略和触发器信息；没有在生产执行。
- 核对旧 HEAD Create 无暂停开关，已准备仅暂停 Create 的桥接补丁并验证可应用于仓库 HEAD；未应用于本工作树或生产。旧部署 URL、maxDuration、实际生产 commit 与历史回调路由仍待核验，不能声称旧实例已经排空。

## 已实际验证

- 119 项离线支付/目录/数据库测试通过，含60个价格数量组合、十五 SKU 文件检查、关闭 SKU 夹具、隔离配置拒绝、Preview Live 拦截及新测试 SQL 验证。
- 14 项桌面/移动浏览器测试通过；海螺小号主图实际 decode，两个尺寸主图不同，价格和 SKU 正确。
- TypeScript、lint、Production build、git diff 检查结果见 reports 中当前日志。
- 桥接补丁在临时旧 HEAD 副本通过 git apply --check，不修改现有代码工件。
- 新脚本语法检查通过；空配置模板校验返回拒绝，符合预期，不会凭模板启动付款。
- Git 忽略验证：`.env.local` / `.env.sandbox.local` 被忽略；空值模板允许跟踪。

## 尚未执行

真实 Sandbox 账户/API/交易/验签、独立 Supabase 实例迁移与 PostgREST 探测、Vercel Preview 部署及其回调可达性均未执行。脚本准备不等于集成测试通过。

当前没有专用配置，也未安装 Docker、购买服务、改变正式政策或配送国家。商业政策和生产配送范围仍待确认；测试名单不能作为正式销售承诺。

## 下一步

用户按 preview-sandbox-setup.md 复用原 Sandbox App，确认独立 Supabase 测试项目，将配置留在本地独立文件，仅提供路径；随后执行已授权的隔离数据库与 Sandbox 测试。Preview 部署依然需要明确授权，本轮没有部署。
