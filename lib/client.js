window.__ModuleLoader__.load({
	id: "dsh-audiogen",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react_dom_client = require("react-dom/client");
		let react = require("react");
		let react_jsx_runtime = require("react/jsx-runtime");
		let _deepseek_ai_dsh_client_store = require("@deepseek-ai/dsh-client-store");
		//#region src/protocol.ts
		/** Same-origin route family (loopback-only, mirroring dsh-imagegen). */
		const SETTINGS_API = {
			describe: "/api/dsh-audiogen/settings/describe",
			mutate: "/api/dsh-audiogen/settings/mutate"
		};
		/** The audio-generation proxy route. */
		const GENERATE_API = "/api/dsh-audiogen/generate";
		/** Loopback-only task cancellation route (aborts the host-side upstream call). */
		const TASK_API = { cancel: "/api/dsh-audiogen/task/cancel" };
		/** Loopback-only prompt enhancement route (uses the agent's default model). */
		const ENHANCE_API = "/api/dsh-audiogen/prompt/enhance";
		/** Host-mediated built-in provider catalog (channels the user can instantiate). */
		const PRESETS_API = "/api/dsh-audiogen/presets";
		/** LLM model catalog: candidates for the prompt-enhance model (from the Settings → Models providers). */
		const LLM_MODELS_API = "/api/dsh-audiogen/llm/models";
		/** Host-mediated model/voice discovery endpoint. */
		const MODEL_API = { discover: "/api/dsh-audiogen/models/discover" };
		const VOICES_API = {
			list: "/api/dsh-audiogen/voices/list",
			/** Provider voice catalog (Fish Audio's public list) for the panel's picker. */
			catalog: "/api/dsh-audiogen/voices/catalog",
			delete: "/api/dsh-audiogen/voices/delete",
			recommend: "/api/dsh-audiogen/voices/recommend",
			recommendHistory: {
				list: "/api/dsh-audiogen/voices/recommend-history/list",
				remove: "/api/dsh-audiogen/voices/recommend-history/remove"
			}
		};
		/** Host-persisted generation history routes. */
		const HISTORY_API = {
			list: "/api/dsh-audiogen/history/list",
			append: "/api/dsh-audiogen/history/append",
			remove: "/api/dsh-audiogen/history/remove",
			clear: "/api/dsh-audiogen/history/clear",
			audio: "/api/dsh-audiogen/history/audio"
		};
		/** Host-persisted resource-library routes. */
		const LIBRARY_API = {
			list: "/api/dsh-audiogen/library/list",
			save: "/api/dsh-audiogen/library/save",
			update: "/api/dsh-audiogen/library/update",
			remove: "/api/dsh-audiogen/library/remove",
			audio: "/api/dsh-audiogen/library/audio"
		};
		//#endregion
		//#region src/client/api.ts
		/**
		* Browser-side API client for the audio generation, history and
		* resource-library routes.
		*/
		/** POST helper: the host API requires the JSON content type on every POST. */
		function postJson(path, body, signal) {
			return fetch(path, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(body),
				...signal === void 0 ? {} : { signal }
			});
		}
		var AudiogenApi = class {
			async generate(request, signal) {
				return await (await postJson(GENERATE_API, {
					...request,
					taskId: request.taskId
				}, signal)).json();
			}
			/** Cancel an in-flight task: the host aborts every in-flight upstream call and skips the remaining models. */
			async cancelTask(taskId) {
				await postJson(TASK_API.cancel, { taskId }).catch(() => {});
			}
			/** Prompt enhance (reuses the agent default model). */
			async enhancePrompt(prompt, mode) {
				const body = await (await postJson(ENHANCE_API, {
					prompt,
					mode
				})).json();
				return {
					ok: body.ok === true,
					...body.enhanced === void 0 ? {} : { enhanced: body.enhanced },
					...body.code === void 0 ? {} : { code: body.code },
					...body.message === void 0 ? {} : { message: body.message }
				};
			}
			async history() {
				const body = await (await postJson(HISTORY_API.list, {})).json();
				return body.ok === true ? body.history ?? [] : [];
			}
			/** Delete one history record (returns the remaining list). */
			async removeHistory(id) {
				const body = await (await postJson(HISTORY_API.remove, { id })).json();
				return body.ok === true ? body.history ?? [] : [];
			}
			async clearHistory() {
				await postJson(HISTORY_API.clear, {});
			}
			async libraryList() {
				const body = await (await postJson(LIBRARY_API.list, {})).json();
				return body.ok === true ? body.entries ?? [] : [];
			}
			async librarySave(request) {
				const body = await (await postJson(LIBRARY_API.save, request)).json();
				return {
					ok: body.ok === true,
					...body.entry === void 0 ? {} : { entry: body.entry },
					...body.message === void 0 ? {} : { message: body.message }
				};
			}
			async libraryUpdate(request) {
				const body = await (await postJson(LIBRARY_API.update, request)).json();
				return {
					ok: body.ok === true,
					...body.entry === void 0 ? {} : { entry: body.entry },
					...body.message === void 0 ? {} : { message: body.message }
				};
			}
			async libraryRemove(ids) {
				return { ok: (await (await postJson(LIBRARY_API.remove, { ids })).json()).ok === true };
			}
			/** Vendor voice browse/filter (MiniMax / ElevenLabs). */
			async voiceList(request) {
				const body = await (await postJson(VOICES_API.list, request)).json();
				return {
					ok: body.ok === true,
					...body.vendor === void 0 ? {} : { vendor: body.vendor },
					...body.channel === void 0 ? {} : { channel: body.channel },
					...body.voices === void 0 ? {} : { voices: body.voices },
					...body.truncated === void 0 ? {} : { truncated: body.truncated },
					...body.note === void 0 ? {} : { note: body.note },
					...body.code === void 0 ? {} : { code: body.code },
					...body.message === void 0 ? {} : { message: body.message }
				};
			}
			/** Provider voice catalog (Fish Audio) for the panel's voice picker. */
			async voiceCatalog(request) {
				const body = await (await postJson(VOICES_API.catalog, request)).json();
				return {
					ok: body.ok === true,
					...body.source === void 0 ? {} : { source: body.source },
					...body.channel === void 0 ? {} : { channel: body.channel },
					...body.voices === void 0 ? {} : { voices: body.voices },
					...body.message === void 0 ? {} : { message: body.message }
				};
			}
			/** Read the latest N AI voice recommendation records (shared by the panel and the agent). */
			async voiceRecommendHistory(limit = 20) {
				const body = await (await postJson(VOICES_API.recommendHistory.list, { limit })).json();
				return {
					ok: body.ok === true,
					...body.entries === void 0 ? {} : { entries: body.entries },
					...body.message === void 0 ? {} : { message: body.message }
				};
			}
			/** Delete one AI voice recommendation record. */
			async voiceRecommendHistoryRemove(id) {
				const body = await (await postJson(VOICES_API.recommendHistory.remove, { id })).json();
				return {
					ok: body.ok === true,
					...body.message === void 0 ? {} : { message: body.message }
				};
			}
			/** Delete a vendor voice (irreversible; confirm=true is required). */
			async voiceDelete(request) {
				const body = await (await postJson(VOICES_API.delete, request)).json();
				return {
					ok: body.ok === true,
					...body.message === void 0 ? {} : { message: body.message },
					...body.code === void 0 ? {} : { code: body.code }
				};
			}
			/** Recommend voices for a requirement description with the agent default model (MiniMax / ElevenLabs). */
			async voiceRecommend(request) {
				const body = await (await postJson(VOICES_API.recommend, request)).json();
				return {
					ok: body.ok === true,
					...body.vendor === void 0 ? {} : { vendor: body.vendor },
					...body.channel === void 0 ? {} : { channel: body.channel },
					...body.requirement === void 0 ? {} : { requirement: body.requirement },
					...body.candidate_count === void 0 ? {} : { candidate_count: body.candidate_count },
					...body.top_k === void 0 ? {} : { top_k: body.top_k },
					...body.recommendations === void 0 ? {} : { recommendations: body.recommendations },
					...body.note === void 0 ? {} : { note: body.note },
					...body.code === void 0 ? {} : { code: body.code },
					...body.message === void 0 ? {} : { message: body.message }
				};
			}
		};
		//#endregion
		//#region src/client/controller.ts
		var AudioGenController = class {
			panelOpen = false;
			listeners = /* @__PURE__ */ new Set();
			getSnapshot() {
				return { panelOpen: this.panelOpen };
			}
			subscribe(fn) {
				this.listeners.add(fn);
				return () => {
					this.listeners.delete(fn);
				};
			}
			open() {
				if (this.panelOpen) return;
				this.panelOpen = true;
				this.notify();
			}
			close() {
				if (!this.panelOpen) return;
				this.panelOpen = false;
				this.notify();
			}
			toggle() {
				if (this.panelOpen) this.close();
				else this.open();
			}
			notify() {
				for (const fn of [...this.listeners]) fn();
			}
		};
		//#endregion
		//#region src/client/locale/en.ts
		const en = {
			"entry.label": "AI Audio",
			"entry.tooltip": "Open the AI audio panel (TTS / music / SFX)",
			"panel.title": "AI Audio",
			"tab.studio": "Studio",
			"tab.library": "Library",
			"tab.voices": "Voices",
			"mode.tts": "Text to speech",
			"mode.music": "Music",
			"mode.sfx": "Sound effects",
			"mode.voiceDesign": "Voice design",
			"prompt.placeholder": "Text to speak, or a music/SFX/voice-design description…",
			"prompt.required": "Prompt or text is required",
			"model.label": "Model",
			"voice.label": "Voice",
			"speed.label": "Speed",
			"duration.label": "Duration (s)",
			"format.label": "Format",
			"generate": "Generate",
			"generating": "Generating…",
			"download": "Download",
			"result.empty": "Generated audio will appear here.",
			"result.done": "Done — {count} audio file(s).",
			"history.title": "History",
			"history.empty": "No audio history yet.",
			"config.missing": "No audio API configured. Open Settings → Plugins → dsh-audiogen and add a channel.",
			"config.disabled": "The plugin is disabled. Enable it in Settings.",
			"config.retry": "Retry",
			"settings.title": "AI Audio (dsh-audiogen)",
			"settings.description": "Configure multi-vendor audio generation endpoints and keys",
			"settings.collapse": "Collapse",
			"settings.expand": "Expand",
			"settings.enabled": "Enable plugin",
			"settings.announceToAgent": "Tell agents this plugin is available",
			"settings.allowAgentAudio": "Allow agents to generate audio",
			"settings.autoSaveLibrary": "Auto-save generated audio to the library",
			"settings.maxConcurrent": "Maximum concurrent generations (in-flight upstream calls, default 5)",
			"settings.enhanceModel": "Prompt-enhancement model (LLM)",
			"settings.enhanceModelDefault": "Follow the agent default model (Settings → Models)",
			"settings.enhanceModelHint": "Used by \"✨ Enhance prompt\" and the generate_audio enhance_prompt parameter; empty follows the default model in Settings → Models.",
			"settings.enhanceModelFailed": "Failed to load the model list",
			"settings.save": "Save",
			"settings.saving": "Saving…",
			"settings.discard": "Discard",
			"settings.unsaved": "Unsaved changes",
			"settings.readOnly": "Settings are read-only.",
			"channels.title": "Audio channels",
			"channels.hint": "Each channel is an independent audio vendor or API endpoint.",
			"channels.empty": "No channels yet.",
			"channels.addProvider": "+ Add provider",
			"channels.addProviderLoading": "Loading providers…",
			"channels.addProviderFailed": "Failed to load the provider catalog. Click to retry.",
			"channels.addCustom": "+ Add custom provider",
			"channels.edit": "Edit",
			"channels.delete": "Delete",
			"channels.confirm": "Confirm delete",
			"channels.cancel": "Cancel",
			"channels.keySet": "Key set",
			"channels.keyMissing": "No key",
			"channels.modelCount": "{n} model(s)/voice(s)",
			"channels.noModels": "No models configured",
			"channels.statusReady": "Ready",
			"channels.statusIncomplete": "Incomplete",
			"channels.untitled": "Untitled channel",
			"channel.title": "Channel settings",
			"channel.editTitle": "Edit channel",
			"channel.provider": "Provider",
			"channel.providerCustom": "Custom provider",
			"channel.providerCustomHint": "Any OpenAI-compatible TTS or generic audio POST endpoint",
			"channel.site": "Website",
			"channel.name": "Name",
			"channel.namePlaceholder": "Channel name (e.g. MiniMax main)",
			"channel.apiUrl": "API URL",
			"channel.apiUrlPlaceholder": "Provider default",
			"channel.apiUrlHint": "Leave blank to use the provider default.",
			"channel.apiKey": "API key",
			"channel.apiKeyHint": "Enter the API key to use this channel.",
			"channel.apiKeyStoredHint": "A key is stored; leave blank to keep it, or enter a new one.",
			"channel.clearKey": "Clear key",
			"channel.customSettings": "Custom settings",
			"channel.modelsTitle": "Model / voice catalog",
			"channel.modelsCount": "{n} model(s)/voice(s)",
			"channel.modelsNone": "None",
			"channel.modelsEmpty": "No models yet: the panel and agents will have nothing to pick. You can still send an ID outside the catalog after saving.",
			"channel.modelAlias": "Display name",
			"channel.modelId": "Upstream ID",
			"channel.modelCategory": "Category",
			"channel.category.auto": "Auto",
			"channel.category.tts": "Speech",
			"channel.category.music": "Music",
			"channel.category.sfx": "SFX",
			"channel.category.voice_design": "Voice design",
			"channel.category.voice_clone": "Voice clone",
			"channel.category.stableDual": "Music + SFX (auto)",
			"channel.category.stableDualHint": "Stable Audio models are auto-detected as Music + SFX by model name; no category needed.",
			"channel.addModel": "Add model",
			"channel.removeModel": "Remove",
			"channel.fetchModels": "Fetch available models",
			"channel.fetchingModels": "Fetching…",
			"channel.discoverNeedsUrlKey": "Fill in the API URL and key to fetch models",
			"channel.fetchEmpty": "No audio-related models found.",
			"channel.discoverSource": "Source: {source}",
			"channel.candidates": "{n} available model(s)/voice(s) found",
			"channel.stabilityHint": "Stable Audio models (stable-audio-*) apply to both Music and SFX; the panel detects them by model name. The category only affects the default display. Official API does not support TTS.",
			"channel.selectAll": "Select all",
			"channel.clearSelection": "Clear",
			"channel.adoptSelected": "Add selected ({n})",
			"channel.default": "Set as default channel",
			"channel.cancel": "Cancel",
			"channel.save": "Save channel"
		};
		//#endregion
		//#region src/client/locale/ru.ts
		const ru = {
			"entry.label": "AI-аудио",
			"entry.tooltip": "Панель AI-аудио (синтез речи / музыка / звуковые эффекты)",
			"panel.title": "AI-аудио",
			"tab.studio": "Студия",
			"tab.library": "Библиотека",
			"tab.voices": "Голоса",
			"mode.tts": "Синтез речи",
			"mode.music": "Музыка",
			"mode.sfx": "Звуковые эффекты",
			"mode.voiceDesign": "Дизайн голоса",
			"prompt.placeholder": "Текст для озвучивания или описание музыки, звукового эффекта либо дизайна голоса…",
			"prompt.required": "Нужен промпт или текст",
			"model.label": "Модель",
			"voice.label": "Голос",
			"speed.label": "Скорость",
			"duration.label": "Длительность (с)",
			"format.label": "Формат",
			"generate": "Сгенерировать",
			"generating": "Генерация…",
			"download": "Скачать",
			"result.empty": "Здесь появится сгенерированное аудио.",
			"result.done": "Готово, аудиофайлов: {count}.",
			"history.title": "История",
			"history.empty": "История аудио пока пуста.",
			"config.missing": "API для аудио не настроен. Откройте «Настройки → Плагины → dsh-audiogen» и добавьте канал.",
			"config.disabled": "Плагин отключён. Включите его в настройках.",
			"config.retry": "Повторить",
			"settings.title": "AI-аудио (dsh-audiogen)",
			"settings.description": "Настройте адреса и ключи сервисов генерации аудио разных провайдеров",
			"settings.collapse": "Свернуть",
			"settings.expand": "Развернуть",
			"settings.enabled": "Включить плагин",
			"settings.announceToAgent": "Сообщать агентам об этом плагине",
			"settings.allowAgentAudio": "Разрешить агентам генерировать аудио",
			"settings.autoSaveLibrary": "Автоматически сохранять сгенерированное аудио в библиотеку",
			"settings.maxConcurrent": "Максимум одновременных генераций (запросов к вышестоящему сервису, по умолчанию 5)",
			"settings.enhanceModel": "Модель улучшения промптов (LLM)",
			"settings.enhanceModelDefault": "Использовать модель агента по умолчанию (Настройки → Модели)",
			"settings.enhanceModelHint": "Используется кнопкой «✨ Улучшить промпт» и параметром enhance_prompt в generate_audio; если пусто, берётся модель по умолчанию из Настроек → Модели.",
			"settings.enhanceModelFailed": "Не удалось загрузить список моделей",
			"settings.save": "Сохранить",
			"settings.saving": "Сохранение…",
			"settings.discard": "Отменить изменения",
			"settings.unsaved": "Несохранённые изменения",
			"settings.readOnly": "Настройки доступны только для чтения.",
			"channels.title": "Аудиоканалы",
			"channels.hint": "Каждый канал — это отдельный провайдер аудио или адрес API.",
			"channels.empty": "Каналов пока нет.",
			"channels.addProvider": "+ Добавить провайдера",
			"channels.addProviderLoading": "Загрузка провайдеров…",
			"channels.addProviderFailed": "Не удалось загрузить каталог провайдеров. Нажмите, чтобы повторить.",
			"channels.addCustom": "+ Добавить своего провайдера",
			"channels.edit": "Изменить",
			"channels.delete": "Удалить",
			"channels.confirm": "Подтвердить удаление",
			"channels.cancel": "Отмена",
			"channels.keySet": "Ключ задан",
			"channels.keyMissing": "Ключ не задан",
			"channels.modelCount": "Моделей/голосов: {n}",
			"channels.noModels": "Модели не настроены",
			"channels.statusReady": "Готов",
			"channels.statusIncomplete": "Не настроен",
			"channels.untitled": "Канал без названия",
			"channel.title": "Настройки канала",
			"channel.editTitle": "Изменить канал",
			"channel.provider": "Провайдер",
			"channel.providerCustom": "Свой провайдер",
			"channel.providerCustomHint": "Любой совместимый с OpenAI эндпоинт синтеза речи или произвольный POST-эндпоинт для аудио",
			"channel.site": "Сайт",
			"channel.name": "Название",
			"channel.namePlaceholder": "Название канала (например, MiniMax основной)",
			"channel.apiUrl": "URL API",
			"channel.apiUrlPlaceholder": "Как у провайдера по умолчанию",
			"channel.apiUrlHint": "Оставьте пустым, чтобы использовать адрес провайдера по умолчанию.",
			"channel.apiKey": "API-ключ",
			"channel.apiKeyHint": "Введите API-ключ, чтобы использовать этот канал.",
			"channel.apiKeyStoredHint": "Ключ сохранён; оставьте поле пустым, чтобы оставить его, или введите новый.",
			"channel.clearKey": "Очистить ключ",
			"channel.customSettings": "Свои настройки",
			"channel.modelsTitle": "Каталог моделей и голосов",
			"channel.modelsCount": "Моделей/голосов: {n}",
			"channel.modelsNone": "Нет",
			"channel.modelsEmpty": "Моделей пока нет: в панели и у агентов не из чего будет выбирать. После сохранения всё равно можно передать ID вне каталога.",
			"channel.modelAlias": "Отображаемое название",
			"channel.modelId": "ID вышестоящего сервиса",
			"channel.modelCategory": "Категория",
			"channel.category.auto": "Авто",
			"channel.category.tts": "Речь",
			"channel.category.music": "Музыка",
			"channel.category.sfx": "Звуковые эффекты",
			"channel.category.voice_design": "Дизайн голоса",
			"channel.category.voice_clone": "Клонирование голоса",
			"channel.category.stableDual": "Музыка + звуковые эффекты (авто)",
			"channel.category.stableDualHint": "Модели Stable Audio автоматически определяются как музыка + звуковые эффекты по имени модели; категория не нужна.",
			"channel.addModel": "Добавить модель",
			"channel.removeModel": "Убрать",
			"channel.fetchModels": "Загрузить доступные модели",
			"channel.fetchingModels": "Загрузка…",
			"channel.discoverNeedsUrlKey": "Укажите URL API и ключ, чтобы загрузить модели",
			"channel.fetchEmpty": "Модели для аудио не найдены.",
			"channel.discoverSource": "Источник: {source}",
			"channel.candidates": "Найдено доступных моделей/голосов: {n}",
			"channel.stabilityHint": "Модели Stable Audio (stable-audio-*) подходят и для музыки, и для звуковых эффектов; панель определяет их по имени модели. Категория влияет только на отображение по умолчанию. Официальный API не поддерживает синтез речи.",
			"channel.selectAll": "Выбрать все",
			"channel.clearSelection": "Очистить",
			"channel.adoptSelected": "Добавить выбранные ({n})",
			"channel.default": "Сделать каналом по умолчанию",
			"channel.cancel": "Отмена",
			"channel.save": "Сохранить канал"
		};
		//#endregion
		//#region src/client/helpers.ts
		/**
		* Shared panel helpers: active-dictionary pick and a small error extractor.
		*/
		function dictionary() {
			return (typeof document !== "undefined" ? document.documentElement.lang : "en").toLowerCase().startsWith("ru") ? { ...ru } : { ...en };
		}
		function tt(key, values) {
			const text = dictionary()[key] ?? key;
			if (values === void 0) return text;
			let rendered = text;
			for (const [name, value] of Object.entries(values)) rendered = rendered.replaceAll(`{${name}}`, String(value));
			return rendered;
		}
		//#endregion
		//#region src/client/icons.tsx
		function Svg(props) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
				width: "1em",
				height: "1em",
				viewBox: props.viewBox ?? "0 0 16 16",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "1.5",
				strokeLinecap: "round",
				strokeLinejoin: "round",
				"aria-hidden": "true",
				children: props.children
			});
		}
		function PlayIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Svg, {
				viewBox: "0 0 16 16",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					d: "M5 3.2v9.6a.6.6 0 0 0 .9.5l7.5-4.8a.6.6 0 0 0 0-1L5.9 2.7a.6.6 0 0 0-.9.5Z",
					fill: "currentColor",
					stroke: "none"
				})
			});
		}
		function PauseIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(Svg, {
				viewBox: "0 0 16 16",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
					x: "4.2",
					y: "2.8",
					width: "2.6",
					height: "10.4",
					rx: "0.9",
					fill: "currentColor",
					stroke: "none"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
					x: "9.2",
					y: "2.8",
					width: "2.6",
					height: "10.4",
					rx: "0.9",
					fill: "currentColor",
					stroke: "none"
				})]
			});
		}
		function StarIcon(props) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Svg, {
				viewBox: "0 0 16 16",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					d: "M8 1.9l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.2l-3.6 1.9.7-4.1-3-2.9 4.1-.6L8 1.9Z",
					fill: props.filled === true ? "currentColor" : "none"
				})
			});
		}
		function DownloadIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(Svg, {
				viewBox: "0 0 16 16",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M8 2.5v7M8 9.5l-2.6-2.6M8 9.5l2.6-2.6" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M2.8 10.8v1.7a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-1.7" })]
			});
		}
		function TrashIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Svg, {
				viewBox: "0 0 16 16",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M3 4.4h10M6.2 2.9h3.6M5.2 4.4l.5 8a1 1 0 0 0 1 .9h2.6a1 1 0 0 0 1-.9l.5-8" })
			});
		}
		function SearchIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(Svg, {
				viewBox: "0 0 16 16",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
					cx: "7",
					cy: "7",
					r: "4.2"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "m10.2 10.2 3 3" })]
			});
		}
		function CopyIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(Svg, {
				viewBox: "0 0 16 16",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
					x: "5.4",
					y: "5.4",
					width: "7.4",
					height: "7.4",
					rx: "1.2"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M10.6 5.4V4a1.2 1.2 0 0 0-1.2-1.2H4A1.2 1.2 0 0 0 2.8 4v5.4A1.2 1.2 0 0 0 4 10.6h1.4" })]
			});
		}
		function CheckIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Svg, {
				viewBox: "0 0 16 16",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "m3.2 8.4 3.1 3.1L12.8 4.9" })
			});
		}
		function VolumeIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(Svg, {
				viewBox: "0 0 16 16",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					d: "M2.8 6.2v3.6h2.4l3 2.6V3.6l-3 2.6H2.8Z",
					fill: "currentColor",
					stroke: "none"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M10.4 5.6a3.4 3.4 0 0 1 0 4.8M12 4.2a5.6 5.6 0 0 1 0 7.6" })]
			});
		}
		function MuteIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(Svg, {
				viewBox: "0 0 16 16",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					d: "M2.8 6.2v3.6h2.4l3 2.6V3.6l-3 2.6H2.8Z",
					fill: "currentColor",
					stroke: "none"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "m10.4 6.2 3.2 3.6M13.6 6.2l-3.2 3.6" })]
			});
		}
		function MicIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(Svg, {
				viewBox: "0 0 16 16",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
					x: "5.8",
					y: "2",
					width: "4.4",
					height: "7.2",
					rx: "2.2"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M3.2 8a4.8 4.8 0 0 0 9.6 0M8 12.8V14" })]
			});
		}
		function MusicNoteIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(Svg, {
				viewBox: "0 0 16 16",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M6.2 12.6V4l6-1.4v8.6" }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						cx: "4.7",
						cy: "12.6",
						r: "1.7"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						cx: "10.7",
						cy: "11.2",
						r: "1.7"
					})
				]
			});
		}
		function WaveIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Svg, {
				viewBox: "0 0 16 16",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M2 6h1M4.5 3.5v9M7.2 2v12M9.9 4v8M12.6 5.5v5M14.5 6.5v3" })
			});
		}
		function GridIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(Svg, {
				viewBox: "0 0 16 16",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
						x: "2.5",
						y: "2.5",
						width: "4.6",
						height: "4.6",
						rx: "1"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
						x: "8.9",
						y: "2.5",
						width: "4.6",
						height: "4.6",
						rx: "1"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
						x: "2.5",
						y: "8.9",
						width: "4.6",
						height: "4.6",
						rx: "1"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
						x: "8.9",
						y: "8.9",
						width: "4.6",
						height: "4.6",
						rx: "1"
					})
				]
			});
		}
		function ListIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(Svg, {
				viewBox: "0 0 16 16",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M5.4 4.2h8.2M5.4 8h8.2M5.4 11.8h8.2" }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						cx: "2.8",
						cy: "4.2",
						r: "0.8",
						fill: "currentColor",
						stroke: "none"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						cx: "2.8",
						cy: "8",
						r: "0.8",
						fill: "currentColor",
						stroke: "none"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						cx: "2.8",
						cy: "11.8",
						r: "0.8",
						fill: "currentColor",
						stroke: "none"
					})
				]
			});
		}
		//#endregion
		//#region src/client/settings-scope.ts
		/**
		* Browser-side settings scope for the dsh-audiogen namespace, served by the
		* plugin's own loopback bridge routes (/api/dsh-audiogen/settings). The
		* official rc.6 settings scope answers "unavailable" for every third-party
		* namespace (the host-apiproxy allowlist is hard-coded), so this package
		* re-serves its namespace through the host settings seam over a same-origin,
		* loopback-only HTTP pair — the same pattern the dsh-web-ui family bridge
		* uses, self-contained per plugin.
		*/
		/** Settings wire face over the bridge routes (fetch-backed). */
		function createBridgeApi(fetchFn) {
			const post = async (path, body) => {
				try {
					const response = await fetchFn(path, {
						method: "POST",
						headers: { "content-type": "application/json" },
						body: JSON.stringify(body)
					});
					if (!response.ok) return { result: {
						ok: false,
						code: "internal",
						message: `bridge HTTP ${response.status}`
					} };
					return { result: await response.json() };
				} catch {
					return { result: {
						ok: false,
						code: "internal",
						message: "settings bridge unreachable"
					} };
				}
			};
			return { settings: {
				describe: async (payload) => post(SETTINGS_API.describe, payload),
				mutate: async (payload) => post(SETTINGS_API.mutate, payload)
			} };
		}
		/**
		* A SettingsScope over the bridge face: serialized queue, revision-fenced
		* writes, recovery read after a refusal. Mirrors the official controller's
		* ordering but trusts the Host-seam value without re-running the wire-schema
		* validation — the seam already validated it.
		*/
		var BridgeScopeController = class {
			api;
			spec;
			store;
			/** Whether the namespace currently holds a stored secret (e.g. apiKey). */
			keySet;
			/** Individual secret presence bits, keyed by the settings field name. */
			secretSets;
			tail = Promise.resolve();
			disposed = false;
			constructor(api, spec) {
				this.api = api;
				this.spec = spec;
				this.store = (0, _deepseek_ai_dsh_client_store.createSnapshotStore)({
					status: "loading",
					value: void 0,
					base: void 0,
					user: void 0,
					revision: void 0,
					writable: false,
					mode: "host"
				});
				this.keySet = (0, _deepseek_ai_dsh_client_store.createSnapshotStore)(false);
				this.secretSets = (0, _deepseek_ai_dsh_client_store.createSnapshotStore)({});
			}
			getSnapshot() {
				return this.store.getSnapshot();
			}
			/** Whether a stored secret exists (from the redacted view's secrets list). */
			getKeySetSnapshot() {
				return this.keySet.getSnapshot();
			}
			/** Observe the secret-set flag. */
			subscribeKeySet(listener) {
				return this.keySet.subscribe(listener);
			}
			/** Whether a specific secret field currently has a stored value. */
			getSecretSetSnapshot(field) {
				return this.secretSets.getSnapshot()[field] === true;
			}
			/** Observe changes to individual secret-field presence bits. */
			subscribeSecretSets(listener) {
				return this.secretSets.subscribe(listener);
			}
			subscribe(listener) {
				return this.store.subscribe(listener);
			}
			/** Queue a bridge refresh. */
			load() {
				return this.enqueue(() => this.read());
			}
			set(field, value) {
				return this.enqueue(() => this.writeOps([{
					op: "set",
					path: [field],
					value
				}]));
			}
			unset(field) {
				return this.enqueue(() => this.writeOps([{
					op: "unset",
					path: [field]
				}]));
			}
			/** Official SettingsScope mutation entry: several path ops in one revision-fenced mutate call. */
			mutate(ops, expectedRevision) {
				return this.enqueue(() => this.writeOps(ops, expectedRevision));
			}
			/** Apply several path ops in one revision-fenced mutate call (atomic save).
			*  Path ops may address plain-object fields (e.g. `channelSecrets.<id>`),
			*  but never navigate *inside* arrays — write array fields wholesale. */
			mutateOps(ops) {
				return this.enqueue(() => this.writeOps(ops));
			}
			async dispose() {
				this.disposed = true;
				await this.tail;
			}
			enqueue(operation) {
				if (this.disposed) return Promise.resolve();
				const task = this.tail.then(async () => {
					if (this.disposed) return;
					await operation();
				});
				this.tail = task.catch(() => {});
				return task;
			}
			async read() {
				let response;
				try {
					response = await this.api.describe({});
				} catch {
					if (!this.disposed) this.store.update((draft) => {
						draft.status = "unavailable";
					});
					return;
				}
				if (!response.result.ok || this.disposed) {
					if (!this.disposed) this.store.update((draft) => {
						draft.status = "unavailable";
					});
					return;
				}
				const { namespaces, writable } = response.result.value;
				const view = namespaces?.find((candidate) => candidate.ns === this.spec.namespace);
				if (view === void 0) {
					this.store.update((draft) => {
						draft.status = "unavailable";
						draft.writable = writable === true;
					});
					this.keySet.set(false);
					this.secretSets.set({});
					return;
				}
				this.accept(view, writable);
			}
			async writeOps(ops, expectedRevision) {
				const revision = expectedRevision ?? this.getSnapshot().revision;
				let response;
				try {
					response = await this.api.mutate({
						ns: this.spec.namespace,
						ops: [...ops],
						...revision === void 0 ? {} : { expectedRevision: revision }
					});
				} catch {
					await this.read();
					return;
				}
				if (!response.result.ok || this.disposed) {
					await this.read();
					return;
				}
				this.accept(response.result.value, void 0);
			}
			accept(view, writable) {
				this.store.update((draft) => {
					draft.revision = view.revision;
					draft.base = view.base;
					draft.user = view.user;
					if (writable !== void 0) draft.writable = writable;
					draft.status = "ready";
					draft.value = view.value;
				});
				const secretSets = Object.fromEntries((view.secrets ?? []).map((secret) => [secret.path.join("."), secret.set]));
				this.keySet.set(Object.values(secretSets).some(Boolean));
				this.secretSets.set(secretSets);
			}
		};
		/**
		* Bind the dsh-audiogen settings scope over the bridge routes and start its
		* initial read (the caller mounts nothing until the scope settles).
		* @param fetchFn - the fetch implementation (the global fetch on loopback).
		* @returns the scope; unavailable when the bridge is unreachable.
		*/
		function bindAudiogenScope(fetchFn = fetch) {
			const controller = new BridgeScopeController(createBridgeApi(fetchFn).settings, { namespace: "dsh-audiogen" });
			controller.load();
			return controller;
		}
		function audioModelOptions(config) {
			const channels = config?.channels ?? [];
			if (channels.length === 0) return { models: [] };
			const defaultId = config?.defaultChannelId !== void 0 && channels.some((channel) => channel.id === config.defaultChannelId) ? config.defaultChannelId : channels[0].id;
			const ordered = [defaultId, ...channels.filter((channel) => channel.id !== defaultId).map((channel) => channel.id)];
			const models = [];
			const seen = /* @__PURE__ */ new Set();
			for (const id of ordered) {
				const channel = channels.find((candidate) => candidate.id === id);
				for (const model of channel.models) {
					if (model.alias === "" || seen.has(model.alias)) continue;
					seen.add(model.alias);
					models.push({
						alias: model.alias,
						...model.category === void 0 ? {} : { category: model.category },
						channelId: channel.id,
						channelName: channel.name,
						preset: channel.preset
					});
				}
			}
			return models.length > 0 ? {
				models,
				defaultChannelId: defaultId
			} : {
				models: [],
				defaultChannelId: defaultId
			};
		}
		//#endregion
		//#region src/client/field-specs.ts
		const PRESET_MINIMAX = "minimax";
		const PRESET_ELEVENLABS = "elevenlabs";
		const PRESET_STABILITY = "stability-audio";
		/** Music output formats supported per preset (the intersection is used for global fields). */
		const MUSIC_FORMATS = {
			[PRESET_MINIMAX]: [
				"mp3",
				"wav",
				"pcm"
			],
			[PRESET_ELEVENLABS]: ["mp3", "wav"],
			[PRESET_STABILITY]: ["mp3", "wav"]
		};
		const MUSIC_KEYS = [
			"duration",
			"format",
			"lyrics",
			"instrumental",
			"sampleRate",
			"bitrate"
		];
		const TTS_KEYS = [
			"voice",
			"instructions",
			"speed",
			"format",
			"emotion",
			"vol",
			"pitch",
			"toneText",
			"sampleRate",
			"bitrate",
			"audioChannel",
			"subtitle"
		];
		const SFX_KEYS = [
			"duration",
			"format",
			"sampleRate",
			"bitrate",
			"loop",
			"promptInfluence",
			"seed",
			"steps",
			"cfgScale"
		];
		function presetSupports(preset, key, mode) {
			const p = preset.toLowerCase();
			if (!(MUSIC_KEYS.includes(key) ? MUSIC_KEYS : TTS_KEYS.includes(key) ? TTS_KEYS : SFX_KEYS).includes(key)) return true;
			switch (key) {
				case "lyrics":
				case "instrumental": return p === PRESET_MINIMAX || p === PRESET_ELEVENLABS;
				case "sampleRate":
				case "bitrate": return p === PRESET_MINIMAX || mode === "sfx" && p === PRESET_ELEVENLABS;
				case "audioChannel": return p === PRESET_MINIMAX;
				case "instructions": return p === "custom" || p === "openai" || p === "";
				case "emotion":
				case "vol":
				case "pitch":
				case "toneText":
				case "subtitle": return p === PRESET_MINIMAX;
				case "loop":
				case "promptInfluence": return p === PRESET_ELEVENLABS;
				case "seed":
				case "steps":
				case "cfgScale": return p === PRESET_STABILITY;
				default: return true;
			}
		}
		const SPECS = {
			duration: {
				label: "Duration (s)",
				type: "number",
				min: 1,
				max: 200,
				placeholder: "30",
				hint: "duration; MiniMax music ≤190, ElevenLabs music 3-600 (converted to ms), Stability 190/380 depending on the model"
			},
			format: {
				label: "Output format",
				type: "select",
				options: [
					"mp3",
					"wav",
					"pcm",
					"flac",
					"ogg"
				],
				hint: "format / output_format / response_format"
			},
			lyrics: {
				label: "Lyrics (empty in instrumental mode; separate stanzas with blank lines)",
				type: "text",
				placeholder: "First stanza…\n\nSecond stanza…",
				hint: "MiniMax lyrics / ElevenLabs lyrics_text"
			},
			instrumental: {
				label: "Instrumental (no lyrics/vocals)",
				type: "checkbox",
				hint: "MiniMax is_instrumental / ElevenLabs force_instrumental"
			},
			sampleRate: {
				label: "Sample rate",
				type: "select",
				options: [
					"16000",
					"24000",
					"32000",
					"44100"
				],
				placeholder: "Default (44100)",
				hint: "audio_setting.sample_rate: 16000-44100"
			},
			bitrate: {
				label: "Bitrate bps",
				type: "select",
				options: [
					"32000",
					"64000",
					"128000",
					"256000"
				],
				placeholder: "Default (256000)",
				hint: "audio_setting.bitrate: 32000-256000"
			},
			audioChannel: {
				label: "Channels",
				type: "select",
				options: ["1", "2"],
				placeholder: "Default (1)",
				hint: "audio_setting.channel (TTS)"
			},
			voice: {
				label: "Voice",
				type: "text",
				placeholder: "Custom voice",
				hint: "voice_id (required for MiniMax) / voice (ElevenLabs) / provider-specific voice id for custom channels — leave empty to use the provider default (Fish Audio: any of its voice reference ids)"
			},
			instructions: {
				label: "Instructions (style / emotion)",
				type: "text",
				placeholder: "e.g. laugh, whisper, speak slowly",
				hint: "instructions: extra style/emotion hints for OpenAI-compatible endpoints (OpenRouter supports it)"
			},
			speed: {
				label: "Speed",
				type: "number",
				min: .5,
				max: 2,
				step: .1,
				placeholder: "1.0",
				hint: "speed (MiniMax 0.5-2)"
			},
			emotion: {
				label: "Emotion",
				type: "text",
				placeholder: "happy / sad / angry / nervous…",
				hint: "voice_setting.emotion",
				advanced: true
			},
			vol: {
				label: "Volume (0-10)",
				type: "number",
				min: 0,
				max: 10,
				step: .5,
				placeholder: "1",
				hint: "voice_setting.vol",
				advanced: true
			},
			pitch: {
				label: "Pitch (-12~12)",
				type: "number",
				min: -12,
				max: 12,
				placeholder: "0",
				hint: "voice_setting.pitch",
				advanced: true
			},
			toneText: {
				label: "Pronunciation dictionary (one per line: \"word/pronunciation\")",
				type: "text",
				placeholder: "word/(chu3)(li3)\nstory/dangerous",
				hint: "pronunciation_dict.tone",
				advanced: true
			},
			subtitle: {
				label: "Generate subtitles (subtitle_enable)",
				type: "checkbox",
				hint: "subtitle_enable",
				advanced: true
			},
			loop: {
				label: "Loop sound effect (seamless loop)",
				type: "checkbox",
				hint: "ElevenLabs loop (eleven_text_to_sound_v2 only)"
			},
			promptInfluence: {
				label: "Prompt influence (0-1)",
				type: "number",
				min: 0,
				max: 1,
				step: .1,
				placeholder: "0.3",
				hint: "prompt_influence: higher follows the prompt more closely"
			},
			seed: {
				label: "seed",
				type: "number",
				min: 0,
				max: 4294967294,
				placeholder: "Default (random)",
				hint: "Stable Audio seed (same params reproduce the audio)"
			},
			steps: {
				label: "steps",
				type: "number",
				min: 4,
				max: 100,
				placeholder: "Default",
				hint: "Stable Audio sampling steps (2: 30-100; 2.5/3: 4-8)"
			},
			cfgScale: {
				label: "cfg_scale",
				type: "number",
				min: 1,
				max: 25,
				placeholder: "Default",
				hint: "Stable Audio prompt adherence (2 default 7, 2.5/3 default 1)"
			}
		};
		function specOf(key, presets) {
			return {
				key,
				...SPECS[key],
				...presets === void 0 ? {} : { presets }
			};
		}
		/** Sound-effect output codecs per preset (ElevenLabs = output_format codec; Stability = mp3/wav). */
		const SFX_FORMATS = {
			[PRESET_ELEVENLABS]: [
				"mp3",
				"pcm",
				"ulaw",
				"alaw",
				"opus"
			],
			[PRESET_STABILITY]: ["mp3", "wav"]
		};
		/** ElevenLabs SFX output_format sample rates (Hz) and bitrates (kbps) enums. */
		const ELEVENLABS_SFX_SAMPLE_RATES = [
			"8000",
			"16000",
			"22050",
			"24000",
			"32000",
			"44100",
			"48000"
		];
		const ELEVENLABS_SFX_BITRATES = [
			"32",
			"48",
			"64",
			"96",
			"128",
			"192"
		];
		/** Options for a field by (field × channel preset × mode); unknown combinations return undefined (callers fall back to the global options).
		*  Global fields and the per-model override matrix share the same enums so the two never diverge. */
		function fieldOptionsFor(key, preset, mode) {
			const p = preset.toLowerCase();
			if (key === "format") {
				if (mode === "sfx") return SFX_FORMATS[p] ?? [
					"mp3",
					"wav",
					"pcm"
				];
				if (mode === "music") return MUSIC_FORMATS[p] ?? [
					"mp3",
					"wav",
					"pcm"
				];
				return;
			}
			if (key === "sampleRate") return p === PRESET_ELEVENLABS ? ELEVENLABS_SFX_SAMPLE_RATES : p === PRESET_MINIMAX ? SPECS.sampleRate.options : void 0;
			if (key === "bitrate") return p === PRESET_ELEVENLABS ? ELEVENLABS_SFX_BITRATES : p === PRESET_MINIMAX ? SPECS.bitrate.options : void 0;
		}
		/** The "global field" list for the current mode + selected model set (channel set). */
		function globalFieldSpecs(mode, presets) {
			if (mode === "voice_recommend") return [];
			const list = [];
			const all = (key, keys) => keys.includes(key) && presets.every((preset) => presetSupports(preset, key, mode));
			if (mode === "tts") {
				list.push(specOf("voice"), specOf("speed"));
				if (all("instructions", TTS_KEYS)) list.push(specOf("instructions"));
				list.push({
					...specOf("format"),
					options: [
						"mp3",
						"wav",
						"flac",
						"ogg",
						"pcm"
					]
				});
				const advanced = [
					"emotion",
					"vol",
					"pitch",
					"toneText",
					"sampleRate",
					"bitrate",
					"audioChannel",
					"subtitle"
				].filter((key) => all(key, TTS_KEYS) && presets.length > 0);
				for (const key of advanced) list.push(specOf(key));
			} else if (mode === "music") {
				list.push(specOf("duration"));
				const supported = presets.length === 0 ? [[
					"mp3",
					"wav",
					"pcm"
				]] : presets.map((preset) => MUSIC_FORMATS[preset.toLowerCase()] ?? ["mp3", "wav"]);
				const intersect = supported.reduce((acc, cur) => acc.filter((item) => cur.includes(item)), supported[0] ?? ["mp3", "wav"]);
				list.push({
					...specOf("format"),
					options: intersect.length > 0 ? intersect : ["mp3", "wav"]
				});
				if (all("lyrics", MUSIC_KEYS) && presets.length > 0) list.push(specOf("lyrics"));
				if (all("instrumental", MUSIC_KEYS) && presets.length > 0) list.push(specOf("instrumental"));
				if (all("sampleRate", MUSIC_KEYS) && presets.length > 0) list.push(specOf("sampleRate"));
				if (all("bitrate", MUSIC_KEYS) && presets.length > 0) list.push(specOf("bitrate"));
			} else if (mode === "sfx") {
				list.push(specOf("duration"));
				const supported = presets.length === 0 ? [[
					"mp3",
					"wav",
					"pcm"
				]] : presets.map((preset) => SFX_FORMATS[preset.toLowerCase()] ?? ["mp3", "wav"]);
				const intersect = supported.reduce((acc, cur) => acc.filter((item) => cur.includes(item)), supported[0] ?? ["mp3"]);
				list.push({
					...specOf("format"),
					options: intersect.length > 0 ? intersect : ["mp3"]
				});
				if (all("loop", SFX_KEYS) && presets.length > 0) list.push(specOf("loop"));
				if (all("promptInfluence", SFX_KEYS) && presets.length > 0) list.push(specOf("promptInfluence"));
				if (all("sampleRate", SFX_KEYS) && presets.length > 0) list.push({
					...specOf("sampleRate"),
					options: presets.flatMap((preset) => fieldOptionsFor("sampleRate", preset, mode) ?? []),
					placeholder: "Default (44100)",
					hint: "ElevenLabs SFX sample rate (Hz): combined with format/bitrate into output_format (e.g. mp3_22050_32); pcm/ulaw/alaw carry no bitrate"
				});
				if (all("bitrate", SFX_KEYS) && presets.length > 0) list.push({
					...specOf("bitrate"),
					label: "Bitrate (kbps)",
					options: presets.flatMap((preset) => fieldOptionsFor("bitrate", preset, mode) ?? []),
					placeholder: "Default (128)",
					hint: "ElevenLabs SFX bitrate (kbps, not bps): combined with format/sample rate into output_format; 192 needs a Creator plan or above"
				});
				if (all("seed", SFX_KEYS) && presets.length > 0) list.push(specOf("seed"), specOf("steps"), specOf("cfgScale"));
			}
			return list;
		}
		/** Full field set of the "per-model parameter override" matrix (including applicable-channel tags). */
		function overrideRowSpecs(mode) {
			if (mode === "voice_recommend") return [];
			const rows = [];
			const presets = [
				["format", [
					PRESET_MINIMAX,
					PRESET_ELEVENLABS,
					PRESET_STABILITY
				]],
				["duration", [
					PRESET_MINIMAX,
					PRESET_ELEVENLABS,
					PRESET_STABILITY
				]],
				["voice", [PRESET_MINIMAX, PRESET_ELEVENLABS]],
				["speed", [PRESET_MINIMAX, PRESET_ELEVENLABS]],
				["lyrics", [PRESET_MINIMAX, PRESET_ELEVENLABS]],
				["instrumental", [PRESET_MINIMAX, PRESET_ELEVENLABS]],
				["sampleRate", mode === "sfx" ? [PRESET_ELEVENLABS] : [PRESET_MINIMAX]],
				["bitrate", mode === "sfx" ? [PRESET_ELEVENLABS] : [PRESET_MINIMAX]],
				["audioChannel", [PRESET_MINIMAX]],
				["emotion", [PRESET_MINIMAX]],
				["vol", [PRESET_MINIMAX]],
				["pitch", [PRESET_MINIMAX]],
				["toneText", [PRESET_MINIMAX]],
				["subtitle", [PRESET_MINIMAX]],
				["loop", [PRESET_ELEVENLABS]],
				["promptInfluence", [PRESET_ELEVENLABS]],
				["seed", [PRESET_STABILITY]],
				["steps", [PRESET_STABILITY]],
				["cfgScale", [PRESET_STABILITY]]
			];
			for (const [key, applicable] of presets) {
				const spec = specOf(key, applicable);
				rows.push({
					...spec,
					presets: applicable
				});
			}
			return rows;
		}
		/** Display name of a channel preset. */
		function presetLabel(preset) {
			if (preset === PRESET_MINIMAX) return "MiniMax";
			if (preset === PRESET_ELEVENLABS) return "ElevenLabs";
			if (preset === PRESET_STABILITY) return "Stability";
			if (preset === "openai-tts") return "OpenAI";
			return "Custom";
		}
		//#endregion
		//#region \0dsh-css:/Users/daniilvasin/Desktop/dsh-audiogen-eng-ru/src/client/audio-panel.module.css.mjs
		const css$5 = ".H7zelq_panel{background:var(--dsw-alias-bg-base,#f7f7f8);min-width:0;height:100%;min-height:0;color:var(--dsw-alias-label-primary,#1f2328);font-family:var(--dsw-font-family,system-ui, sans-serif);flex-direction:column;gap:12px;padding:14px 16px 16px;display:flex;position:relative}.H7zelq_panel,.H7zelq_panel *,.H7zelq_panel :before,.H7zelq_panel :after{box-sizing:border-box}.H7zelq_header{flex:none;justify-content:space-between;align-items:center;gap:12px;display:flex}.H7zelq_title{color:var(--dsw-alias-label-primary,#1f2328);white-space:nowrap;margin:0;font-size:16px;font-weight:700}.H7zelq_tabs{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-2,#f3f4f6);border-radius:10px;align-items:center;gap:2px;padding:3px;display:inline-flex}.H7zelq_tab{min-height:27px;color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer;background:0 0;border:0;border-radius:8px;align-items:center;gap:6px;padding:0 12px;font-family:inherit;font-size:12.5px;transition:color .12s,background .12s;display:inline-flex}.H7zelq_tab:hover{color:var(--dsw-alias-label-primary,#1f2328)}.H7zelq_tab[data-active=true]{color:var(--dsw-alias-label-primary,#1f2328);background:var(--dsw-alias-bg-layer-1,#fff);font-weight:600;box-shadow:0 1px 3px #0000001a}.H7zelq_studio{flex:1;gap:14px;min-width:0;min-height:0;display:flex}.H7zelq_formCol{scrollbar-width:thin;scrollbar-color:var(--dsw-alias-border-l2) transparent;flex-direction:column;flex:none;gap:11px;width:380px;min-width:320px;max-width:440px;min-height:0;padding:2px;display:flex;overflow-y:auto}.H7zelq_formCol::-webkit-scrollbar{width:8px}.H7zelq_formCol::-webkit-scrollbar-thumb{background:var(--dsw-alias-border-l2);border-radius:999px}.H7zelq_modeRow{flex-wrap:wrap;gap:6px;display:flex}.H7zelq_modeButton{border:1px solid var(--dsw-alias-border-l2,#d1d5db);background:var(--dsw-alias-bg-layer-1,#fff);min-width:0;min-height:34px;color:var(--dsw-alias-label-secondary,#6b7280);white-space:nowrap;cursor:pointer;border-radius:9px;flex:auto;justify-content:center;align-items:center;padding:6px 10px;font-family:inherit;font-size:11.5px;transition:border-color .12s,color .12s,background .12s;display:flex}.H7zelq_modeButton:hover{border-color:var(--dsw-alias-label-dimmed,#9ca3af);color:var(--dsw-alias-label-primary,#1f2328)}.H7zelq_modeButton[data-active=true]{border-color:var(--dsw-alias-brand-primary,#2563eb);color:var(--dsw-alias-brand-primary,#2563eb);background:color-mix(in srgb, var(--dsw-alias-brand-primary,#2563eb) 8%, transparent);font-weight:600}.H7zelq_label{color:var(--dsw-alias-label-secondary,#6b7280);flex-direction:column;gap:5px;font-size:12px;font-weight:600;display:flex}.H7zelq_input,.H7zelq_textarea{border:1px solid var(--dsw-alias-border-l2,#d1d5db);background:var(--dsw-alias-bg-layer-2,#fff);width:100%;min-height:36px;color:var(--dsw-alias-label-primary,#1f2328);border-radius:9px;outline:none;padding:7px 10px;font-family:inherit;font-size:13px;transition:border-color .12s,box-shadow .12s}.H7zelq_input:focus,.H7zelq_textarea:focus{border-color:var(--dsw-alias-brand-primary,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary,#2563eb) 14%, transparent)}.H7zelq_textarea{resize:vertical;min-height:96px}.H7zelq_checkbox{color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer;align-items:center;gap:7px;font-size:12px;font-weight:600;display:flex}.H7zelq_checkbox input{accent-color:var(--dsw-alias-brand-primary,#2563eb);margin:0}.H7zelq_radioGroup{align-items:center;gap:8px;display:flex}.H7zelq_radioOption{border:1px solid var(--dsw-alias-border-l2,#d1d5db);background:var(--dsw-alias-bg-layer-2,#fff);color:var(--dsw-alias-label-primary,#1f2328);cursor:pointer;border-radius:9px;align-items:center;gap:6px;padding:7px 12px;font-size:13px;font-weight:500;transition:border-color .12s,background .12s;display:flex}.H7zelq_radioOption input{accent-color:var(--dsw-alias-brand-primary,#2563eb);margin:0}.H7zelq_radioOption[data-active=true]{border-color:var(--dsw-alias-brand-primary,#2563eb);background:color-mix(in srgb, var(--dsw-alias-brand-primary,#2563eb) 8%, transparent);font-weight:600}.H7zelq_hint{color:var(--dsw-alias-label-tertiary,#9ca3af);margin:0;font-size:11.5px;line-height:1.55}.H7zelq_row{align-items:flex-end;gap:8px;display:flex}.H7zelq_row .H7zelq_label{flex:1;min-width:0}.H7zelq_advanced{border:1px dashed var(--dsw-alias-border-l2,#d1d5db);background:var(--dsw-alias-bg-layer-1,#fff);border-radius:10px;flex-direction:column;gap:9px;padding:9px 11px;display:flex}.H7zelq_advanced summary{cursor:pointer;color:var(--dsw-alias-label-secondary,#6b7280);font-size:12px;font-weight:600}.H7zelq_generate{background:var(--dsw-alias-label-primary,#1f2328);color:var(--dsw-alias-bg-layer-3,#fff);cursor:pointer;border:0;border-radius:10px;padding:10px 14px;font-family:inherit;font-size:13px;font-weight:600;transition:opacity .12s,transform 80ms}.H7zelq_generate:hover:not(:disabled){opacity:.92}.H7zelq_generate:active:not(:disabled){transform:translateY(1px)}.H7zelq_generate:disabled{opacity:.5;cursor:default}.H7zelq_resultCol{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-1,#fff);scrollbar-width:thin;scrollbar-color:var(--dsw-alias-border-l2) transparent;border-radius:12px;flex-direction:column;flex:1;gap:10px;min-width:0;max-width:760px;padding:14px;display:flex;overflow-y:auto}.H7zelq_resultCol::-webkit-scrollbar{width:8px}.H7zelq_resultCol::-webkit-scrollbar-thumb{background:var(--dsw-alias-border-l2);border-radius:999px}.H7zelq_resultEmpty{text-align:center;color:var(--dsw-alias-label-secondary,#6b7280);flex-direction:column;flex:1;justify-content:center;align-items:center;gap:6px;font-size:13px;display:flex}.H7zelq_resultEmptyIcon{background:var(--dsw-alias-bg-layer-2,#f3f4f6);border-radius:50%;justify-content:center;align-items:center;width:52px;height:52px;margin-bottom:4px;font-size:24px;display:inline-flex}.H7zelq_resultEmptyHint{color:var(--dsw-alias-label-tertiary,#9ca3af);margin:0;font-size:11.5px}.H7zelq_error{border:1px solid var(--dsw-alias-label-error,#b91c1c);background:color-mix(in srgb, var(--dsw-alias-label-error,#b91c1c) 6%, transparent);color:var(--dsw-alias-label-error,#b91c1c);border-radius:9px;flex:none;margin:0;padding:9px 12px;font-size:12.5px;line-height:1.55}.H7zelq_resultMeta{color:var(--dsw-alias-label-tertiary,#9ca3af);flex:none;align-items:center;gap:8px;font-size:12px;display:flex}.H7zelq_resultModeChip{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-2,#f3f4f6);color:var(--dsw-alias-label-secondary,#6b7280);border-radius:999px;padding:2px 9px;font-size:11px}.H7zelq_audioList{gap:10px;display:grid}.H7zelq_audioCard{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-2,#f7f7f8);border-radius:12px;flex-direction:column;gap:8px;padding:12px;transition:border-color .12s;display:flex}.H7zelq_audioCard[data-saved=true]{border-color:color-mix(in srgb, var(--dsw-alias-brand-primary,#2563eb) 42%, var(--dsw-alias-border-l1,#e5e7eb));background:color-mix(in srgb, var(--dsw-alias-brand-primary,#2563eb) 5%, var(--dsw-alias-bg-layer-2,#f7f7f8))}.H7zelq_audioCardHead{flex-wrap:wrap;align-items:center;gap:6px;min-width:0;display:flex}.H7zelq_voiceIdChip{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-1,#fff);max-width:100%;color:var(--dsw-alias-label-secondary,#6b7280);text-overflow:ellipsis;white-space:nowrap;border-radius:999px;padding:2px 9px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10.5px;overflow:hidden}.H7zelq_savedChip{background:color-mix(in srgb, var(--dsw-alias-brand-primary,#2563eb) 12%, transparent);color:var(--dsw-alias-brand-primary,#2563eb);border-radius:999px;align-items:center;gap:5px;padding:2px 9px;font-size:11px;font-weight:600;display:inline-flex}.H7zelq_audioCardIndex{color:var(--dsw-alias-label-tertiary,#9ca3af);font-variant-numeric:tabular-nums;margin-left:auto;font-size:11px}.H7zelq_audioCardActions{flex-wrap:wrap;align-items:center;gap:6px;display:flex}.H7zelq_ghostButton{border:1px solid var(--dsw-alias-border-l2,#d1d5db);min-height:27px;color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer;background:0 0;border-radius:999px;align-items:center;gap:5px;padding:3px 11px;font-family:inherit;font-size:12px;text-decoration:none;transition:color .12s,border-color .12s,background .12s;display:inline-flex}.H7zelq_ghostButton:hover{color:var(--dsw-alias-brand-primary,#2563eb);border-color:var(--dsw-alias-brand-primary,#2563eb);background:color-mix(in srgb, var(--dsw-alias-brand-primary,#2563eb) 8%, transparent)}.H7zelq_compareBox{border:1px dashed var(--dsw-alias-brand-primary,#2563eb);background:color-mix(in srgb, var(--dsw-alias-brand-primary,#2563eb) 4%, var(--dsw-alias-bg-layer-1,#fff));border-radius:10px;flex-direction:column;gap:7px;padding:9px 11px;display:flex}.H7zelq_compareChips{flex-wrap:wrap;gap:6px;display:flex}.H7zelq_compareChip{border:1px solid var(--dsw-alias-border-l2,#d1d5db);background:var(--dsw-alias-bg-layer-1,#fff);min-height:27px;color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer;border-radius:999px;align-items:center;padding:0 11px;font-family:inherit;font-size:12px;transition:color .12s,border-color .12s,background .12s;display:inline-flex}.H7zelq_compareChip:hover{color:var(--dsw-alias-label-primary,#1f2328);border-color:var(--dsw-alias-label-dimmed,#9ca3af)}.H7zelq_compareChip[data-active=true]{color:var(--dsw-alias-brand-primary,#2563eb);border-color:var(--dsw-alias-brand-primary,#2563eb);background:color-mix(in srgb, var(--dsw-alias-brand-primary,#2563eb) 9%, transparent);font-weight:600}.H7zelq_compareBoard{flex-direction:column;gap:12px;display:flex}.H7zelq_compareGroup{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-2,#f7f7f8);border-radius:12px;flex-direction:column;gap:8px;padding:11px;display:flex}.H7zelq_compareGroup[data-state=running]{border-color:color-mix(in srgb, var(--dsw-alias-brand-primary,#2563eb) 45%, var(--dsw-alias-border-l1,#e5e7eb))}.H7zelq_compareGroup[data-state=done]{border-color:color-mix(in srgb, #10b981 45%, var(--dsw-alias-border-l1,#e5e7eb))}.H7zelq_compareGroup[data-state=error]{border-color:color-mix(in srgb, var(--dsw-alias-label-error,#b91c1c) 45%, var(--dsw-alias-border-l1,#e5e7eb))}.H7zelq_compareGroupHead{justify-content:space-between;align-items:center;gap:10px;display:flex}.H7zelq_compareModelName{background:var(--dsw-alias-bg-layer-1,#fff);border:1px solid var(--dsw-alias-border-l1,#e5e7eb);color:var(--dsw-alias-label-primary,#1f2328);text-overflow:ellipsis;white-space:nowrap;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:600;overflow:hidden}.H7zelq_compareState{color:var(--dsw-alias-label-tertiary,#9ca3af);white-space:nowrap;align-items:center;gap:5px;font-size:11px;display:inline-flex}.H7zelq_compareGroup[data-state=running] .H7zelq_compareState{color:var(--dsw-alias-brand-primary,#2563eb)}.H7zelq_compareGroup[data-state=done] .H7zelq_compareState{color:#059669}.H7zelq_compareGroup[data-state=error] .H7zelq_compareState,.H7zelq_hint[data-error]{color:var(--dsw-alias-label-error,#b91c1c)}.H7zelq_historyCol{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-1,#fff);border-radius:12px;flex-direction:column;flex:none;width:250px;min-width:210px;max-width:290px;min-height:0;display:flex;overflow:hidden}.H7zelq_historyHeader{border-bottom:1px solid var(--dsw-alias-border-l1,#e5e7eb);flex:none;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px;display:flex}.H7zelq_historyTitle{color:var(--dsw-alias-label-primary,#1f2328);font-size:13px;font-weight:700}.H7zelq_historyClear{border:1px solid var(--dsw-alias-border-l2,#d1d5db);color:var(--dsw-alias-label-tertiary,#9ca3af);cursor:pointer;background:0 0;border-radius:999px;padding:2px 9px;font-family:inherit;font-size:11px}.H7zelq_historyClear:hover{color:var(--dsw-alias-label-error,#b91c1c);border-color:var(--dsw-alias-label-error,#b91c1c)}.H7zelq_historyList{scrollbar-width:thin;scrollbar-color:var(--dsw-alias-border-l2) transparent;flex-direction:column;flex:1;gap:8px;min-height:0;padding:9px;display:flex;overflow-y:auto}.H7zelq_historyList::-webkit-scrollbar{width:8px}.H7zelq_historyList::-webkit-scrollbar-thumb{background:var(--dsw-alias-border-l2);border-radius:999px}.H7zelq_historyEmpty{text-align:center;color:var(--dsw-alias-label-tertiary,#9ca3af);flex:1;justify-content:center;align-items:center;padding:18px;font-size:12px;display:flex}.H7zelq_historyItem{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-2,#f7f7f8);border-radius:10px;flex-direction:column;gap:6px;padding:9px;display:flex}.H7zelq_historyPrompt{color:var(--dsw-alias-label-primary,#1f2328);-webkit-line-clamp:2;-webkit-box-orient:vertical;font-size:12px;line-height:1.45;display:-webkit-box;overflow:hidden}.H7zelq_historyMeta{color:var(--dsw-alias-label-tertiary,#9ca3af);white-space:nowrap;text-overflow:ellipsis;font-size:10.5px;overflow:hidden}.H7zelq_historyActions{justify-content:flex-end;display:flex}.H7zelq_historyAction{border:1px solid var(--dsw-alias-border-l2,#d1d5db);color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer;background:0 0;border-radius:999px;align-items:center;gap:4px;padding:2px 9px;font-family:inherit;font-size:11px;display:inline-flex}.H7zelq_historyAction:hover{color:var(--dsw-alias-brand-primary,#2563eb);border-color:var(--dsw-alias-brand-primary,#2563eb)}.H7zelq_player{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-1,#fff);border-radius:10px;align-items:center;gap:9px;padding:8px 10px;display:flex}.H7zelq_playerCompact{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-1,#fff);border-radius:9px;align-items:center;gap:8px;padding:6px 8px;display:flex}.H7zelq_playButton{background:var(--dsw-alias-label-primary,#1f2328);width:30px;height:30px;color:var(--dsw-alias-bg-layer-3,#fff);cursor:pointer;border:0;border-radius:50%;flex:none;justify-content:center;align-items:center;transition:opacity .12s,transform 80ms;display:inline-flex}.H7zelq_playerCompact .H7zelq_playButton{width:26px;height:26px}.H7zelq_playButton:hover{opacity:.9}.H7zelq_playButton:active{transform:scale(.94)}.H7zelq_track{background:var(--dsw-alias-border-l2,#d1d5db);cursor:pointer;border-radius:999px;flex:1;min-width:0;height:4px;position:relative}.H7zelq_trackFill{background:var(--dsw-alias-brand-primary,#2563eb);border-radius:999px;position:absolute;inset:0 auto 0 0}.H7zelq_trackKnob{background:var(--dsw-alias-brand-primary,#2563eb);border-radius:50%;width:11px;height:11px;transition:transform .1s;position:absolute;top:50%;transform:translate(-50%,-50%)}.H7zelq_time{font-variant-numeric:tabular-nums;min-width:62px;color:var(--dsw-alias-label-tertiary,#9ca3af);white-space:nowrap;text-align:right;flex:none;font-size:10.5px}.H7zelq_playerCompact .H7zelq_time{min-width:56px;font-size:10px}.H7zelq_muteButton{width:24px;height:24px;color:var(--dsw-alias-label-tertiary,#9ca3af);cursor:pointer;background:0 0;border:0;border-radius:6px;flex:none;justify-content:center;align-items:center;display:inline-flex}.H7zelq_muteButton:hover{color:var(--dsw-alias-label-primary,#1f2328);background:var(--dsw-alias-bg-layer-2,#f3f4f6)}.H7zelq_modalMask{z-index:200;backdrop-filter:blur(3px);background:#0006;place-items:center;padding:20px;display:grid;position:fixed;inset:0}.H7zelq_modal{border:1px solid var(--dsw-alias-border-l2,#d1d5db);background:var(--dsw-alias-bg-layer-1,#fff);border-radius:14px;flex-direction:column;gap:12px;width:440px;max-width:100%;max-height:calc(100vh - 40px);padding:16px;display:flex;box-shadow:0 18px 50px #00000038}.H7zelq_modalHead{color:var(--dsw-alias-label-primary,#1f2328);justify-content:space-between;align-items:center;gap:10px;font-size:14px;display:flex}.H7zelq_modalBody{flex-direction:column;gap:11px;min-height:0;display:flex;overflow-y:auto}.H7zelq_formRow{grid-template-columns:1fr 1fr;gap:10px;display:grid}.H7zelq_modalFoot{justify-content:flex-end;align-items:center;gap:8px;display:flex}.H7zelq_primaryButton{background:var(--dsw-alias-label-primary,#1f2328);min-height:32px;color:var(--dsw-alias-bg-layer-3,#fff);cursor:pointer;border:0;border-radius:8px;align-items:center;gap:6px;padding:0 14px;font-family:inherit;font-size:12.5px;font-weight:600;display:inline-flex}.H7zelq_primaryButton:disabled{opacity:.5;cursor:default}.H7zelq_secondaryButton{border:1px solid var(--dsw-alias-border-l2,#d1d5db);min-height:32px;color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer;background:0 0;border-radius:8px;padding:0 14px;font-family:inherit;font-size:12.5px}.H7zelq_secondaryButton:hover{color:var(--dsw-alias-label-primary,#1f2328);background:var(--dsw-alias-bg-layer-2,#f3f4f6)}.H7zelq_iconButton{width:26px;height:26px;color:var(--dsw-alias-label-tertiary,#9ca3af);cursor:pointer;background:0 0;border:0;border-radius:7px;flex:none;justify-content:center;align-items:center;font-size:16px;line-height:1;display:inline-flex}.H7zelq_iconButton:hover{color:var(--dsw-alias-label-primary,#1f2328);background:var(--dsw-alias-bg-layer-2,#f3f4f6)}.H7zelq_toast{z-index:150;border:1px solid var(--dsw-alias-border-l2,#d1d5db);background:var(--dsw-alias-bg-mask-1,#fff);color:var(--dsw-alias-label-primary,#1f2328);backdrop-filter:blur(6px);pointer-events:none;border-radius:999px;align-items:center;gap:7px;padding:7px 16px;font-size:12.5px;animation:.16s ease-out H7zelq_audiogenToastIn;display:inline-flex;position:absolute;bottom:18px;left:50%;transform:translate(-50%);box-shadow:0 8px 24px #00000038}@keyframes H7zelq_audiogenToastIn{0%{opacity:0;transform:translate(-50%,6px)}to{opacity:1;transform:translate(-50%)}}@media (prefers-reduced-motion:reduce){.H7zelq_toast{animation-duration:1ms}}.H7zelq_modelCheckList{border:1px solid var(--dsw-alias-border-l2,#d1d5db);background:var(--dsw-alias-bg-layer-3,#fff);border-radius:8px;flex-direction:column;gap:4px;max-height:180px;padding:8px;display:flex;overflow-y:auto}.H7zelq_resultGroups{flex-direction:column;gap:16px;display:flex}.H7zelq_resultGroup{flex-direction:column;gap:8px;display:flex}.H7zelq_resultGroupHead{flex-wrap:wrap;align-items:center;gap:8px;display:flex}.H7zelq_resultGroupChip{background:var(--dsw-alias-interactive-bg-hover-accent,#26314824);border:1px solid var(--dsw-alias-border-l2,#d1d5db);color:var(--dsw-alias-label-primary,#1f2328);border-radius:999px;padding:3px 10px;font-size:12px;font-weight:600}.H7zelq_resultGroupError{color:var(--dsw-alias-state-error-primary,#dc2626);font-size:12px}.H7zelq_resultGroupCount{color:var(--dsw-alias-label-tertiary,#9ca3af);font-size:11px}.H7zelq_overrideTable{flex-direction:column;gap:6px;display:flex}.H7zelq_overrideRow{align-items:center;gap:6px;display:flex}.H7zelq_overrideCell{min-width:0;color:var(--dsw-alias-label-secondary,#6b7280);text-overflow:ellipsis;white-space:nowrap;flex:1;font-size:12px;font-weight:500;overflow:hidden}.H7zelq_overrideCell .H7zelq_input{min-height:30px;padding:5px 8px}.H7zelq_overrideCellHead{color:var(--dsw-alias-label-primary,#1f2328);white-space:normal;font-weight:700}.H7zelq_taskList{flex-direction:column;gap:14px;display:flex}.H7zelq_taskCard{border:1px solid var(--dsw-alias-border-l2,#d1d5db);background:var(--dsw-alias-bg-layer-2,#fafafa);border-radius:10px;flex-direction:column;gap:8px;padding:10px 12px;display:flex}.H7zelq_taskCard[data-state=failed]{border-color:var(--dsw-alias-state-error-primary,#dc2626)}.H7zelq_taskCard[data-state=cancelled]{opacity:.75}.H7zelq_taskHead{flex-wrap:wrap;align-items:center;gap:8px;display:flex}.H7zelq_taskLabel{color:var(--dsw-alias-label-primary,#1f2328);text-overflow:ellipsis;white-space:nowrap;max-width:200px;font-size:13px;font-weight:600;overflow:hidden}.H7zelq_taskStatus{color:var(--dsw-alias-label-secondary,#6b7280);font-size:12px}.H7zelq_taskStatus[data-state=done]{color:var(--dsw-alias-state-success-primary,#16a34a)}.H7zelq_taskStatus[data-state=failed]{color:var(--dsw-alias-state-error-primary,#dc2626)}.H7zelq_taskActions{gap:6px;margin-left:auto;display:flex}.H7zelq_historyTabs{flex-wrap:wrap;gap:6px;margin-bottom:10px;display:flex}.H7zelq_historyTab{border:1px solid var(--dsw-alias-border-l2,#d1d5db);cursor:pointer;background:var(--dsw-alias-bg-layer-3,#fff);color:var(--dsw-alias-label-secondary,#6b7280);border-radius:999px;padding:3px 10px;font-size:12px}.H7zelq_historyTab[data-active=true]{background:var(--dsw-alias-interactive-bg-hover-accent,#26314824);color:var(--dsw-alias-label-primary,#1f2328);font-weight:600}.H7zelq_historyTabCount{color:var(--dsw-alias-label-tertiary,#9ca3af);margin-left:4px;font-size:11px}.H7zelq_historyCompareSummary{cursor:pointer;flex-wrap:wrap;align-items:center;gap:8px;display:flex}.H7zelq_historyCompareBadge{color:var(--dsw-alias-label-secondary,#6b7280);border:1px solid var(--dsw-alias-border-l2,#d1d5db);background:var(--dsw-alias-bg-layer-3,#fff);white-space:nowrap;border-radius:999px;padding:1px 8px;font-size:11px;font-weight:600}.H7zelq_historyModelRow{border-top:1px dashed var(--dsw-alias-border-l1,#e5e7eb);flex-direction:column;gap:4px;margin-top:8px;padding-top:8px;display:flex}.H7zelq_overrideOnly{color:var(--dsw-alias-label-tertiary,#9ca3af);font-size:10px;font-weight:500}.H7zelq_overrideDash{color:var(--dsw-alias-label-tertiary,#9ca3af);padding:0 6px}.H7zelq_historyTime{color:var(--dsw-alias-label-tertiary,#9ca3af);white-space:nowrap;margin:2px 0;font-size:11px}.H7zelq_formSection{letter-spacing:.04em;color:var(--dsw-alias-label-tertiary,#9ca3af);border-bottom:1px solid var(--dsw-alias-border-l1,#e5e7eb);margin:10px 0 2px;padding-bottom:4px;font-size:11px;font-weight:700}.H7zelq_formFields{grid-template-columns:1fr 1fr;align-items:end;gap:10px;display:grid}.H7zelq_fieldCell{min-width:0}.H7zelq_fieldFull{grid-column:1/-1}.H7zelq_textarea:disabled{opacity:.55;cursor:not-allowed;background:var(--dsw-alias-bg-layer-2,#f3f4f6)}.H7zelq_modeIcon{margin-right:4px;font-size:13px}.H7zelq_modeButton[data-active=true]{border-color:var(--dsw-alias-interactive-bg-hover-accent,#26314824);background:var(--dsw-alias-interactive-bg-hover-accent,#26314824);color:var(--dsw-alias-label-primary,#1f2328);font-weight:600}.H7zelq_taskBar{background:var(--dsw-alias-border-l1,#e5e7eb);border-radius:999px;flex:1;min-width:60px;height:4px;display:block;overflow:hidden}.H7zelq_taskBar i{background:var(--dsw-alias-interactive-bg-hover-accent,#26314859);border-radius:999px;height:100%;transition:width .3s;display:block}.H7zelq_historyIcon{width:26px;height:26px;color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer;background:0 0;border:1px solid #0000;border-radius:8px;justify-content:center;align-items:center;font-size:14px;display:inline-flex}.H7zelq_historyIcon:hover{background:var(--dsw-alias-interactive-bg-hover-accent,#26314824);color:var(--dsw-alias-label-primary,#1f2328)}.H7zelq_historyIcon[title^=Delete]:hover{color:var(--dsw-alias-state-error-primary,#dc2626)}.H7zelq_historyPrompt{-webkit-line-clamp:2;-webkit-box-orient:vertical;display:-webkit-box;overflow:hidden}.H7zelq_input:focus-visible,.H7zelq_select:focus-visible,.H7zelq_textarea:focus-visible,.H7zelq_modeButton:focus-visible,.H7zelq_ghostButton:focus-visible,.H7zelq_historyAction:focus-visible,.H7zelq_historyIcon:focus-visible{outline:2px solid var(--dsw-alias-interactive-bg-hover-accent,#26314859);outline-offset:1px}.H7zelq_generate:focus-visible{outline:2px solid var(--dsw-alias-interactive-bg-hover-accent,#26314859);outline-offset:2px}@media (width<=1100px){.H7zelq_studio{flex-wrap:wrap}.H7zelq_historyCol{width:100%;min-width:0;max-width:none}}@media (width<=720px){.H7zelq_formCol{width:100%;min-width:0;max-width:none}.H7zelq_resultCol{min-height:320px}}.H7zelq_formSectionRow{justify-content:space-between;align-items:flex-end;gap:8px;display:flex}.H7zelq_formSectionRow .H7zelq_formSection{flex:1}.H7zelq_enhanceCard{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-2,#fafafa);border-radius:10px;flex-direction:column;gap:8px;padding:10px;display:flex}.H7zelq_enhanceCardHead{color:var(--dsw-alias-label-secondary,#6b7280);justify-content:space-between;align-items:center;gap:8px;font-size:12px;display:flex}.H7zelq_enhanceActions{gap:6px;display:flex}.H7zelq_enhanceActionsRow{justify-content:flex-end;margin-top:-4px;display:flex}.H7zelq_recVoiceRow{border-top:1px solid var(--dsw-alias-border-l2,#f3f4f6);align-items:flex-start;gap:8px;padding:8px 0;display:flex}.H7zelq_recVoiceRow:first-of-type{border-top:none}.H7zelq_recRank{background:var(--dsw-accent,#2563eb);color:#fff;border-radius:999px;flex:none;justify-content:center;align-items:center;width:20px;height:20px;margin-top:2px;font-size:11px;font-weight:600;display:inline-flex}.H7zelq_recVoiceBody{flex-direction:column;flex:1;gap:4px;min-width:0;display:flex}.H7zelq_recVoiceHead{align-items:center;gap:6px;display:flex}.H7zelq_recVoiceName{color:var(--dsw-alias-fg,#111827);text-overflow:ellipsis;white-space:nowrap;max-width:260px;font-size:13px;overflow:hidden}.H7zelq_recReason{color:var(--dsw-accent,#2563eb);margin:0;font-size:12.5px;line-height:1.5}.H7zelq_recDescription{color:var(--dsw-alias-fg-l2,#4b5563);white-space:pre-wrap;word-break:break-word;margin:0;font-size:12px;line-height:1.5}.H7zelq_voicePicker{border:1px solid var(--dsw-alias-border-l2,#e5e7eb);background:var(--dsw-alias-bg-layer-1,#fff);border-radius:10px;flex-direction:column;max-height:320px;margin-top:6px;display:flex;overflow:hidden}.H7zelq_voiceSearchRow{border-bottom:1px solid var(--dsw-alias-border-l1,#eef0f2);flex:none;padding:8px}.H7zelq_voiceOptions{flex-direction:column;max-height:264px;padding:4px;display:flex;overflow-y:auto}.H7zelq_voiceOption{font:inherit;color:inherit;text-align:left;cursor:pointer;background:0 0;border:0;border-radius:6px;justify-content:space-between;align-items:baseline;gap:10px;padding:6px 8px;display:flex}.H7zelq_voiceOption:hover,.H7zelq_voiceOption[data-active=true]{background:var(--dsw-alias-bg-layer-2,#f3f4f6)}.H7zelq_voiceTitle{text-overflow:ellipsis;white-space:nowrap;overflow:hidden}.H7zelq_voiceMeta{color:var(--dsw-alias-label-tertiary,#9ca3af);flex:none;font-size:12px}";
		const tagId$5 = "dsh-audiogen/audio-panel.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$5) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-audiogen";
			tag.dataset.pluginCss = tagId$5;
			tag.textContent = css$5;
			document.head.appendChild(tag);
		}
		var audio_panel_module_css_default = {
			"resultGroup": "H7zelq_resultGroup",
			"row": "H7zelq_row",
			"overrideCell": "H7zelq_overrideCell",
			"historyMeta": "H7zelq_historyMeta",
			"voiceIdChip": "H7zelq_voiceIdChip",
			"overrideCellHead": "H7zelq_overrideCellHead",
			"formFields": "H7zelq_formFields",
			"formRow": "H7zelq_formRow",
			"panel": "H7zelq_panel",
			"checkbox": "H7zelq_checkbox",
			"voiceTitle": "H7zelq_voiceTitle",
			"hint": "H7zelq_hint",
			"historyCompareBadge": "H7zelq_historyCompareBadge",
			"voiceOption": "H7zelq_voiceOption",
			"taskActions": "H7zelq_taskActions",
			"recVoiceHead": "H7zelq_recVoiceHead",
			"voiceOptions": "H7zelq_voiceOptions",
			"primaryButton": "H7zelq_primaryButton",
			"muteButton": "H7zelq_muteButton",
			"historyTab": "H7zelq_historyTab",
			"modeButton": "H7zelq_modeButton",
			"historyCompareSummary": "H7zelq_historyCompareSummary",
			"resultGroupError": "H7zelq_resultGroupError",
			"recVoiceRow": "H7zelq_recVoiceRow",
			"recVoiceBody": "H7zelq_recVoiceBody",
			"radioGroup": "H7zelq_radioGroup",
			"taskHead": "H7zelq_taskHead",
			"taskLabel": "H7zelq_taskLabel",
			"playButton": "H7zelq_playButton",
			"historyTitle": "H7zelq_historyTitle",
			"recRank": "H7zelq_recRank",
			"tab": "H7zelq_tab",
			"radioOption": "H7zelq_radioOption",
			"historyTime": "H7zelq_historyTime",
			"resultEmpty": "H7zelq_resultEmpty",
			"resultGroupChip": "H7zelq_resultGroupChip",
			"recDescription": "H7zelq_recDescription",
			"resultCol": "H7zelq_resultCol",
			"modalMask": "H7zelq_modalMask",
			"audioList": "H7zelq_audioList",
			"ghostButton": "H7zelq_ghostButton",
			"resultEmptyIcon": "H7zelq_resultEmptyIcon",
			"player": "H7zelq_player",
			"textarea": "H7zelq_textarea",
			"historyClear": "H7zelq_historyClear",
			"modalFoot": "H7zelq_modalFoot",
			"taskCard": "H7zelq_taskCard",
			"taskBar": "H7zelq_taskBar",
			"resultModeChip": "H7zelq_resultModeChip",
			"historyPrompt": "H7zelq_historyPrompt",
			"compareBoard": "H7zelq_compareBoard",
			"resultGroupCount": "H7zelq_resultGroupCount",
			"resultGroups": "H7zelq_resultGroups",
			"enhanceCardHead": "H7zelq_enhanceCardHead",
			"modalBody": "H7zelq_modalBody",
			"historyTabs": "H7zelq_historyTabs",
			"tabs": "H7zelq_tabs",
			"audioCard": "H7zelq_audioCard",
			"audioCardHead": "H7zelq_audioCardHead",
			"voicePicker": "H7zelq_voicePicker",
			"studio": "H7zelq_studio",
			"fieldCell": "H7zelq_fieldCell",
			"modelCheckList": "H7zelq_modelCheckList",
			"enhanceActions": "H7zelq_enhanceActions",
			"audioCardIndex": "H7zelq_audioCardIndex",
			"resultMeta": "H7zelq_resultMeta",
			"savedChip": "H7zelq_savedChip",
			"modal": "H7zelq_modal",
			"label": "H7zelq_label",
			"header": "H7zelq_header",
			"compareModelName": "H7zelq_compareModelName",
			"fieldFull": "H7zelq_fieldFull",
			"modalHead": "H7zelq_modalHead",
			"iconButton": "H7zelq_iconButton",
			"secondaryButton": "H7zelq_secondaryButton",
			"taskList": "H7zelq_taskList",
			"input": "H7zelq_input",
			"overrideRow": "H7zelq_overrideRow",
			"enhanceCard": "H7zelq_enhanceCard",
			"audioCardActions": "H7zelq_audioCardActions",
			"historyEmpty": "H7zelq_historyEmpty",
			"taskStatus": "H7zelq_taskStatus",
			"overrideOnly": "H7zelq_overrideOnly",
			"historyModelRow": "H7zelq_historyModelRow",
			"compareState": "H7zelq_compareState",
			"audiogenToastIn": "H7zelq_audiogenToastIn",
			"voiceSearchRow": "H7zelq_voiceSearchRow",
			"historyList": "H7zelq_historyList",
			"recReason": "H7zelq_recReason",
			"error": "H7zelq_error",
			"formSection": "H7zelq_formSection",
			"trackFill": "H7zelq_trackFill",
			"modeIcon": "H7zelq_modeIcon",
			"historyIcon": "H7zelq_historyIcon",
			"advanced": "H7zelq_advanced",
			"resultEmptyHint": "H7zelq_resultEmptyHint",
			"title": "H7zelq_title",
			"voiceMeta": "H7zelq_voiceMeta",
			"overrideDash": "H7zelq_overrideDash",
			"compareChip": "H7zelq_compareChip",
			"trackKnob": "H7zelq_trackKnob",
			"enhanceActionsRow": "H7zelq_enhanceActionsRow",
			"track": "H7zelq_track",
			"time": "H7zelq_time",
			"generate": "H7zelq_generate",
			"select": "H7zelq_select",
			"overrideTable": "H7zelq_overrideTable",
			"resultGroupHead": "H7zelq_resultGroupHead",
			"modeRow": "H7zelq_modeRow",
			"compareGroup": "H7zelq_compareGroup",
			"historyItem": "H7zelq_historyItem",
			"formCol": "H7zelq_formCol",
			"historyActions": "H7zelq_historyActions",
			"historyCol": "H7zelq_historyCol",
			"historyHeader": "H7zelq_historyHeader",
			"toast": "H7zelq_toast",
			"historyTabCount": "H7zelq_historyTabCount",
			"recVoiceName": "H7zelq_recVoiceName",
			"formSectionRow": "H7zelq_formSectionRow",
			"compareChips": "H7zelq_compareChips",
			"compareGroupHead": "H7zelq_compareGroupHead",
			"playerCompact": "H7zelq_playerCompact",
			"historyAction": "H7zelq_historyAction",
			"compareBox": "H7zelq_compareBox"
		};
		//#endregion
		//#region src/client/audio-player.tsx
		/**
		* Custom audio player: play/pause, seekable progress and time readout.
		* Replaces the native `<audio controls>` look with a themed control so the
		* panel matches the DSH design tokens in light and dark modes.
		*/
		function format(seconds) {
			if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
			const whole = Math.floor(seconds);
			const minutes = Math.floor(whole / 60);
			const rest = whole % 60;
			return `${minutes}:${rest < 10 ? `0${rest}` : String(rest)}`;
		}
		function AudioPlayer(props) {
			const ref = (0, react.useRef)(null);
			const [playing, setPlaying] = (0, react.useState)(false);
			const [muted, setMuted] = (0, react.useState)(false);
			const [current, setCurrent] = (0, react.useState)(0);
			const [duration, setDuration] = (0, react.useState)(0);
			(0, react.useEffect)(() => {
				setPlaying(false);
				setCurrent(0);
				setDuration(0);
			}, [props.src]);
			const toggle = (0, react.useCallback)(() => {
				const el = ref.current;
				if (el === null) return;
				if (el.paused) el.play().catch(() => {});
				else el.pause();
			}, []);
			const seek = (0, react.useCallback)((event) => {
				const el = ref.current;
				if (el === null || duration <= 0) return;
				const rect = event.currentTarget.getBoundingClientRect();
				el.currentTime = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)) * duration;
			}, [duration]);
			const toggleMute = (0, react.useCallback)(() => {
				const el = ref.current;
				if (el === null) return;
				el.muted = !el.muted;
				setMuted(el.muted);
			}, []);
			const percent = duration > 0 ? Math.min(100, current / duration * 100) : 0;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: props.compact === true ? audio_panel_module_css_default.playerCompact : audio_panel_module_css_default.player,
				"data-playing": playing ? "true" : "false",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("audio", {
						ref,
						src: props.src,
						preload: "metadata",
						onPlay: () => setPlaying(true),
						onPause: () => setPlaying(false),
						onEnded: () => setPlaying(false),
						onTimeUpdate: (event) => setCurrent(event.currentTarget.currentTime),
						onLoadedMetadata: (event) => setDuration(event.currentTarget.duration)
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: audio_panel_module_css_default.playButton,
						"aria-label": playing ? "Pause" : "Play",
						onClick: toggle,
						children: playing ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PauseIcon, {}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PlayIcon, {})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: audio_panel_module_css_default.track,
						role: "slider",
						"aria-label": "Playback position",
						"aria-valuemin": 0,
						"aria-valuemax": Math.round(duration),
						"aria-valuenow": Math.round(current),
						onClick: seek,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: audio_panel_module_css_default.trackFill,
							style: { width: `${percent}%` }
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: audio_panel_module_css_default.trackKnob,
							style: { left: `${percent}%` }
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						className: audio_panel_module_css_default.time,
						children: [format(current), duration > 0 ? ` / ${format(duration)}` : ""]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: audio_panel_module_css_default.muteButton,
						"aria-label": muted ? "Unmute" : "Mute",
						onClick: toggleMute,
						children: muted ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(MuteIcon, {}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(VolumeIcon, {})
					})
				]
			});
		}
		//#endregion
		//#region src/client/library-save-dialog.tsx
		/**
		* "Save to library" dialog: pick type/category, set name/tags/note, then save.
		* Built from either freshly generated audio or a history entry.
		*/
		function typeOfMode(mode) {
			if (mode === "voice_design") return "voice";
			return mode;
		}
		const LIBRARY_TYPE_LABELS = {
			voice: "Voice",
			music: "Music",
			sfx: "Sound effect",
			tts: "TTS speech"
		};
		function parseTags(text) {
			return [...new Set(text.split(/[,\uFF0C\u3001\n]/).map((tag) => tag.trim()).filter((tag) => tag !== ""))].slice(0, 20);
		}
		function guessCategory(type, context) {
			if (type === "voice") {
				const probe = `${context.voiceId ?? ""} ${context.voice ?? ""}`.toLowerCase();
				if (/male|\u7537/.test(probe)) return "male";
				if (/female|\u5973/.test(probe)) return "female";
				return "custom";
			}
			if (type === "tts") return (context.voice ?? context.voiceId ?? "default").replace(/[^a-zA-Z0-9\u4e00-\u9fa5._-]+/g, "_");
			return "";
		}
		function LibrarySaveDialog(props) {
			const { api, files, context } = props;
			const [type, setType] = (0, react.useState)(typeOfMode(context.mode));
			const [category, setCategory] = (0, react.useState)(() => guessCategory(typeOfMode(context.mode), context));
			const [name, setName] = (0, react.useState)("");
			const [tags, setTags] = (0, react.useState)("");
			const [note, setNote] = (0, react.useState)("");
			const [saving, setSaving] = (0, react.useState)(false);
			const [error, setError] = (0, react.useState)(null);
			const isVoice = type === "voice";
			const isTts = type === "tts";
			const defaultName = (0, react.useMemo)(() => {
				const flat = context.prompt.replace(/\s+/g, " ").trim();
				return flat === "" ? "Untitled audio" : flat.length > 40 ? `${flat.slice(0, 40)}…` : flat;
			}, [context.prompt]);
			const switchType = (next) => {
				setType(next);
				setCategory(guessCategory(next, context));
			};
			const save = async () => {
				setSaving(true);
				setError(null);
				try {
					const result = await api.librarySave({
						audioFiles: files.map((file) => ({
							id: file.id,
							file: file.file,
							mime: file.mime,
							...file.voiceId === void 0 ? {} : { voiceId: file.voiceId },
							...file.duration === void 0 ? {} : { duration: file.duration }
						})),
						type,
						...category.trim() !== "" && (isVoice || isTts) ? { category: category.trim() } : {},
						...name.trim() !== "" ? { name: name.trim() } : {},
						...parseTags(tags).length > 0 ? { tags: parseTags(tags) } : {},
						...note.trim() !== "" ? { note: note.trim() } : {},
						provenance: {
							mode: context.mode,
							prompt: context.prompt,
							...context.channel === void 0 ? {} : { channel: context.channel },
							...context.channelId === void 0 ? {} : { channelId: context.channelId },
							...context.model === void 0 ? {} : { model: context.model },
							...context.voice === void 0 ? {} : { voice: context.voice },
							...context.voiceId === void 0 ? {} : { voiceId: context.voiceId },
							...context.params === void 0 ? {} : { params: context.params }
						}
					});
					if (!result.ok || result.entry === void 0) {
						setError(result.message ?? "Save failed");
						return;
					}
					props.onSaved(result.entry);
				} catch (err) {
					setError(err instanceof Error ? err.message : String(err));
				} finally {
					setSaving(false);
				}
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: audio_panel_module_css_default.modalMask,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: audio_panel_module_css_default.modal,
					role: "dialog",
					"aria-modal": "true",
					"aria-label": "Save to library",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: audio_panel_module_css_default.modalHead,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: files.length > 1 ? `Save ${files.length} audio files to the library` : "Save to library" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: audio_panel_module_css_default.iconButton,
								"aria-label": "Close",
								onClick: props.onClose,
								children: "×"
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: audio_panel_module_css_default.modalBody,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: audio_panel_module_css_default.formRow,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
										className: audio_panel_module_css_default.label,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "Resource type" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
											className: audio_panel_module_css_default.input,
											value: type,
											onChange: (event) => switchType(event.target.value),
											children: [
												"voice",
												"music",
												"sfx",
												"tts"
											].map((item) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: item,
												children: LIBRARY_TYPE_LABELS[item]
											}, item))
										})]
									}), isVoice || isTts ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
										className: audio_panel_module_css_default.label,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: isVoice ? "Voice category (male / female)" : "Group by voice (voice key)" }), isVoice ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
											className: audio_panel_module_css_default.input,
											value: category,
											onChange: (event) => setCategory(event.target.value),
											children: [
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
													value: "male",
													children: "Male"
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
													value: "female",
													children: "Female"
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
													value: "custom",
													children: "Uncategorized"
												})
											]
										}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
											className: audio_panel_module_css_default.input,
											value: category,
											onChange: (event) => setCategory(event.target.value),
											placeholder: context.voice ?? "default"
										})]
									}) : null]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: audio_panel_module_css_default.label,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "Name (leave empty to use the prompt)" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										className: audio_panel_module_css_default.input,
										value: name,
										onChange: (event) => setName(event.target.value),
										placeholder: defaultName
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: audio_panel_module_css_default.label,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "Tags (comma-separated, multiple allowed)" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										className: audio_panel_module_css_default.input,
										value: tags,
										onChange: (event) => setTags(event.target.value),
										placeholder: "warm, male, retro…"
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: audio_panel_module_css_default.label,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "Notes (optional)" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
										className: audio_panel_module_css_default.textarea,
										rows: 2,
										value: note,
										onChange: (event) => setNote(event.target.value),
										placeholder: "Use case, style notes…"
									})]
								}),
								error !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: audio_panel_module_css_default.error,
									children: error
								}) : null
							]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: audio_panel_module_css_default.modalFoot,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: audio_panel_module_css_default.secondaryButton,
								onClick: props.onClose,
								children: "Cancel"
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: audio_panel_module_css_default.primaryButton,
								disabled: saving || files.length === 0,
								onClick: () => void save(),
								children: saving ? "Saving…" : "Save to library"
							})]
						})
					]
				})
			});
		}
		//#endregion
		//#region src/client/studio-view.tsx
		/**
		* Studio view: the generation form (left), result cards (center) and the
		* compact generation history (right). Owns the "Add to library" interactions —
		* a pre-generation checkbox, a per-card save dialog, and a history star —
		* plus a model-comparison mode that runs the same prompt across several
		* models and shows one result group per model.
		*/
		/**
		* whether the model applies to the current mode.
		* - stable-audio-* (Stable Audio family): the official text-to-audio protocol uses the same endpoint for music and
		*   sound effects, so these models apply to both "music generation" and "sound-effect generation"; the official API
		*   does not support TTS (speech synthesis), so they never appear under TTS.
		* - Other models: matched by the category configured in settings; auto (uncategorized) applies to every mode.
		*/
		function modelSuitableForMode(entry, mode) {
			if (mode === "voice_design") return false;
			if (/^stable-audio-/i.test(entry.alias)) return mode === "music" || mode === "sfx";
			if (entry.category === void 0) return true;
			if (entry.category === mode) return true;
			return entry.category === "tts" && mode === "tts";
		}
		/** Per-model override value → request field numeric/type conversion (empty values are skipped). */
		function overrideSpread(override) {
			const out = {};
			const val = (override.format ?? "").trim();
			if (val !== "") out.format = val;
			const num = (key) => {
				const raw = (override[key] ?? "").trim();
				if (raw === "") return void 0;
				const parsed = Number(raw);
				return Number.isFinite(parsed) ? parsed : void 0;
			};
			const duration = num("duration");
			if (duration !== void 0) out.duration = duration;
			const voice = (override.voice ?? "").trim();
			if (voice !== "") out.voice = voice;
			const speed = num("speed");
			if (speed !== void 0) out.speed = speed;
			const emotion = (override.emotion ?? "").trim();
			if (emotion !== "") out.emotion = emotion;
			const sampleRate = num("sampleRate");
			if (sampleRate !== void 0) out.sampleRate = sampleRate;
			const bitrate = num("bitrate");
			if (bitrate !== void 0) out.bitrate = bitrate;
			const lyrics = (override.lyrics ?? "").trim();
			if (lyrics !== "") out.lyrics = lyrics;
			const seed = num("seed");
			if (seed !== void 0) out.seed = seed;
			const steps = num("steps");
			if (steps !== void 0) out.steps = steps;
			const cfgScale = num("cfgScale");
			if (cfgScale !== void 0) out.cfgScale = cfgScale;
			return out;
		}
		function taskIdOf(entry) {
			const params = entry.params;
			return typeof params?.taskId === "string" && params.taskId !== "" ? params.taskId : "";
		}
		function modeLabelOf(mode) {
			if (mode === "tts") return tt("mode.tts");
			if (mode === "music") return tt("mode.music");
			if (mode === "sfx") return tt("mode.sfx");
			if (mode === "voice_recommend") return "Voice recommendation";
			return tt("mode.voiceDesign");
		}
		/** History time display (YYYY-MM-DD HH:mm). */
		function formatClock(timestamp) {
			const date = new Date(timestamp);
			if (Number.isNaN(date.getTime())) return "";
			const pad = (n) => String(n).padStart(2, "0");
			return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
		}
		function useConfig$1(scope) {
			const [value, setValue] = (0, react.useState)(scope.getSnapshot().value);
			(0, react.useEffect)(() => scope.subscribe(() => {
				setValue(scope.getSnapshot().value);
			}), [scope]);
			return value;
		}
		function useHistory() {
			const [entries, setEntries] = (0, react.useState)([]);
			const reload = () => {
				fetch(HISTORY_API.list, {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: "{}"
				}).then(async (response) => {
					const body = await response.json();
					if (body.ok === true) setEntries(body.history ?? []);
				}).catch(() => {});
			};
			(0, react.useEffect)(() => {
				reload();
			}, []);
			const clear = () => {
				fetch(HISTORY_API.clear, {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: "{}"
				}).then(() => reload()).catch(() => {});
			};
			return {
				entries,
				reload,
				clear
			};
		}
		function dataUrlOf(audio) {
			return `data:${audio.mime};base64,${audio.b64}`;
		}
		/** Result-card audio source: prefer the same-origin URL (restored history audio has only a URL, no b64); fall back to the data URL when there is none. */
		function srcOf(audio) {
			return audio.url !== "" ? audio.url : dataUrlOf(audio);
		}
		function fileNameOf(url) {
			try {
				return decodeURIComponent(new URL(url, "http://localhost").pathname.split("/").pop() ?? "");
			} catch {
				return "";
			}
		}
		/** Turn a history entry's audio refs into GeneratedAudio-shaped inputs. */
		function audioRefsOfEntry(entry) {
			return entry.audio.map((audio) => {
				const file = fileNameOf(audio.url);
				return {
					id: file.replace(/\.[a-z0-9]+$/i, ""),
					file,
					url: audio.url,
					mime: audio.mime,
					bytes: 0,
					b64: "",
					...audio.duration === void 0 ? {} : { duration: audio.duration },
					...audio.voiceId === void 0 ? {} : { voiceId: audio.voiceId }
				};
			});
		}
		function contextOfEntry(entry) {
			const voiceId = entry.voiceId ?? entry.audio.find((audio) => audio.voiceId !== void 0)?.voiceId;
			return {
				mode: entry.mode,
				prompt: entry.prompt,
				...entry.voice === void 0 ? {} : { voice: entry.voice },
				...voiceId === void 0 ? {} : { voiceId },
				...entry.model === void 0 ? {} : { model: entry.model },
				...entry.channel === void 0 ? {} : { channel: entry.channel },
				...entry.channelId === void 0 ? {} : { channelId: entry.channelId },
				...entry.params === void 0 ? {} : { params: entry.params }
			};
		}
		/** History entry → restore params: prefer the params snapshot; for old records without one, fall back to the entry top-level fields. */
		function paramsOfEntry(entry) {
			return {
				...entry.prompt.trim() !== "" ? { prompt: entry.prompt.trim() } : {},
				...entry.model !== "" ? { model: entry.model } : {},
				...entry.voice === void 0 ? {} : { voice: entry.voice },
				...entry.previewText === void 0 || entry.previewText.trim() === "" ? {} : { previewText: entry.previewText.trim() },
				...entry.speed === void 0 ? {} : { speed: entry.speed },
				...entry.duration === void 0 ? {} : { duration: entry.duration },
				...entry.format === void 0 ? {} : { format: entry.format },
				...entry.channelId === void 0 ? {} : { channelId: entry.channelId },
				...entry.channel === void 0 ? {} : { channel: entry.channel },
				...entry.params === void 0 ? {} : entry.params
			};
		}
		function StudioView(props) {
			const { api, scope, config, reuse } = props;
			const effectiveConfig = useConfig$1(scope);
			const cfg = config ?? effectiveConfig;
			const enabled = cfg?.enabled ?? true;
			const modelOptions = audioModelOptions(cfg);
			const channels = cfg?.channels ?? [];
			const connected = enabled && channels.some((channel) => {
				const keyHeld = scope.getSecretSetSnapshot(`channelSecrets.${channel.id}`);
				return channel.apiUrl.trim() !== "" && keyHeld && (channel.models.length > 0 || channel.preset === "minimax");
			});
			const [mode, setMode] = (0, react.useState)("tts");
			/** Input content kept per mode (TTS text / music-SFX prompt / voice description / voice requirement); switching modes does not disturb the others. */
			const [promptByMode, setPromptByMode] = (0, react.useState)({
				tts: "",
				music: "",
				sfx: "",
				voice_design: "",
				voice_recommend: ""
			});
			const prompt = promptByMode[mode] ?? "";
			const setPrompt = (next) => {
				const target = mode;
				setPromptByMode((current) => current[target] === next ? current : {
					...current,
					[target]: next
				});
			};
			const [previewText, setPreviewText] = (0, react.useState)("");
			const [model, setModel] = (0, react.useState)("");
			const [voice, setVoice] = (0, react.useState)("");
			const [instructions, setInstructions] = (0, react.useState)("");
			const [voiceCatalog, setVoiceCatalog] = (0, react.useState)([]);
			const [catalogLoading, setCatalogLoading] = (0, react.useState)(false);
			const [catalogError, setCatalogError] = (0, react.useState)(null);
			/** Voice-catalog language: '' follows the UI language, 'all' loads every language. */
			const [catalogLang, setCatalogLang] = (0, react.useState)("");
			/** Custom, scrollable picker state (a native datalist cannot be scrolled). */
			const [voicePickerOpen, setVoicePickerOpen] = (0, react.useState)(false);
			const [voiceQuery, setVoiceQuery] = (0, react.useState)("");
			const [speed, setSpeed] = (0, react.useState)("");
			const [duration, setDuration] = (0, react.useState)("");
			const [lyrics, setLyrics] = (0, react.useState)("");
			const [instrumental, setInstrumental] = (0, react.useState)(false);
			const [loop, setLoop] = (0, react.useState)(false);
			const [promptInfluence, setPromptInfluence] = (0, react.useState)("");
			const [format, setFormat] = (0, react.useState)("mp3");
			const [emotion, setEmotion] = (0, react.useState)("");
			const [vol, setVol] = (0, react.useState)("");
			const [pitch, setPitch] = (0, react.useState)("");
			const [toneText, setToneText] = (0, react.useState)("");
			const [sampleRate, setSampleRate] = (0, react.useState)("");
			const [bitrate, setBitrate] = (0, react.useState)("");
			const [audioChannel, setAudioChannel] = (0, react.useState)("");
			const [subtitle, setSubtitle] = (0, react.useState)(false);
			const [enhancing, setEnhancing] = (0, react.useState)(false);
			const [enhancePreview, setEnhancePreview] = (0, react.useState)(null);
			(0, react.useEffect)(() => {
				setEnhancePreview(null);
			}, [mode]);
			const [seed, setSeed] = (0, react.useState)("");
			const [steps, setSteps] = (0, react.useState)("");
			const [cfgScale, setCfgScale] = (0, react.useState)("");
			const [error, setError] = (0, react.useState)(null);
			const [tasks, setTasks] = (0, react.useState)([]);
			const tasksRef = (0, react.useRef)([]);
			(0, react.useEffect)(() => {
				tasksRef.current = tasks;
			}, [tasks]);
			const taskControllers = (0, react.useRef)(/* @__PURE__ */ new Map());
			const [saveToLibrary, setSaveToLibrary] = (0, react.useState)(cfg?.autoSaveToLibrary === true);
			const [savedIds, setSavedIds] = (0, react.useState)(/* @__PURE__ */ new Set());
			const [saveDialog, setSaveDialog] = (0, react.useState)(null);
			const [historyTab, setHistoryTab] = (0, react.useState)("all");
			/** Comparison mode and the selected comparison models are stored per mode, so restoring a comparison task or switching modes never leaks into another mode. */
			const [compareModeByMode, setCompareModeByMode] = (0, react.useState)({
				tts: false,
				music: false,
				sfx: false,
				voice_design: false,
				voice_recommend: false
			});
			const compareMode = compareModeByMode[mode] ?? false;
			const setCompareMode = (next) => {
				const target = mode;
				setCompareModeByMode((current) => current[target] === next ? current : {
					...current,
					[target]: next
				});
			};
			const [compareModelsByMode, setCompareModelsByMode] = (0, react.useState)({
				tts: [],
				music: [],
				sfx: [],
				voice_design: [],
				voice_recommend: []
			});
			const compareModels = compareModelsByMode[mode] ?? [];
			const setCompareModels = (next) => {
				const target = mode;
				setCompareModelsByMode((current) => {
					const previous = current[target] ?? [];
					const updated = typeof next === "function" ? next(previous) : next;
					return updated === previous ? current : {
						...current,
						[target]: updated
					};
				});
			};
			const [overrides, setOverrides] = (0, react.useState)({});
			const { entries, reload, clear } = useHistory();
			const [designChannelId, setDesignChannelId] = (0, react.useState)("");
			(0, react.useMemo)(() => {
				const target = channels.find((candidate) => candidate.id === modelOptions.defaultChannelId) ?? channels[0];
				return target !== void 0 && (target.preset === "minimax" || /minimax/i.test(target.apiUrl));
			}, [channels, modelOptions.defaultChannelId]);
			(0, react.useEffect)(() => {
				if (channels.length === 0) return;
				if (designChannelId === "" || !channels.some((candidate) => candidate.id === designChannelId)) setDesignChannelId(modelOptions.defaultChannelId ?? channels[0].id);
			}, [
				channels,
				modelOptions.defaultChannelId,
				designChannelId
			]);
			const [recommendChannelId, setRecommendChannelId] = (0, react.useState)("");
			(0, react.useEffect)(() => {
				if (channels.length === 0) return;
				if (recommendChannelId === "" || !channels.some((candidate) => candidate.id === recommendChannelId)) setRecommendChannelId(modelOptions.defaultChannelId ?? channels[0].id);
			}, [
				channels,
				modelOptions.defaultChannelId,
				recommendChannelId
			]);
			const [recommendTopK, setRecommendTopK] = (0, react.useState)(5);
			const [recommending, setRecommending] = (0, react.useState)(false);
			const [recommendError, setRecommendError] = (0, react.useState)(null);
			const [recommendResult, setRecommendResult] = (0, react.useState)(null);
			/** Recommendation records on the right (shared host storage with the voice-management page and agent action=recommend). */
			const [recommendRecords, setRecommendRecords] = (0, react.useState)([]);
			const loadRecommendRecords = () => {
				api.voiceRecommendHistory(30).then((response) => setRecommendRecords(response.entries ?? [])).catch(() => {});
			};
			(0, react.useEffect)(() => {
				loadRecommendRecords();
			}, [api]);
			const recommendVoice = async () => {
				const text = prompt.trim();
				if (text === "") {
					setRecommendError("Describe the voice you want first, e.g. \"clear, sweet 17-year-old female voice for a lively heroine\".");
					return;
				}
				if (recommendChannelId === "") {
					setRecommendError("Select a channel first (add one in Settings and fill in the API URL and key).");
					return;
				}
				setRecommending(true);
				setRecommendError(null);
				setRecommendResult(null);
				try {
					const response = await api.voiceRecommend({
						channel: recommendChannelId,
						requirement: text,
						top_k: recommendTopK
					});
					if (response.ok) {
						setRecommendResult({
							channelId: recommendChannelId,
							channel: response.channel ?? "",
							requirement: text,
							candidateCount: response.candidate_count ?? 0,
							voices: response.recommendations ?? []
						});
						loadRecommendRecords();
						props.showToast("Recommendation complete; recorded under \"Recommendation records\" on the right");
					} else setRecommendError(response.message ?? "Voice recommendation failed");
				} catch (err) {
					setRecommendError(err instanceof Error ? err.message : String(err));
				} finally {
					setRecommending(false);
				}
			};
			/** Reuse a voice from a recommendation/record: switch back to TTS and fill in the voice and model. */
			const reuseRecommendVoice = (voiceId, channelId) => {
				const ttsModel = channels.find((item) => item.id === channelId)?.models.find((candidate) => candidate.category === "tts" || /tts|speech|voice|t2a/i.test(candidate.alias));
				setMode("tts");
				setVoice(voiceId);
				if (ttsModel !== void 0 && ttsModel.alias !== "") setModel(ttsModel.alias);
			};
			const removeRecommendRecord = async (id) => {
				await api.voiceRecommendHistoryRemove(id).catch(() => {});
				loadRecommendRecords();
			};
			const visibleModels = (0, react.useMemo)(() => {
				if (mode === "voice_design" || mode === "voice_recommend") return [];
				return modelOptions.models.filter((entry) => modelSuitableForMode(entry, mode)).map((entry) => entry.alias);
			}, [modelOptions.models, mode]);
			/** Channel backing the currently selected model (the voice catalog is per channel). */
			const currentChannelId = (0, react.useMemo)(() => {
				return (modelOptions.models.find((entry) => entry.alias === model) ?? modelOptions.models.find((entry) => entry.alias === (visibleModels[0] ?? "")))?.channelId ?? "";
			}, [
				modelOptions.models,
				model,
				visibleModels
			]);
			/** Voices matching the picker's search box (title or id). */
			const filteredVoices = (0, react.useMemo)(() => {
				const query = voiceQuery.trim().toLowerCase();
				if (query === "") return voiceCatalog;
				return voiceCatalog.filter((entry) => entry.title.toLowerCase().includes(query) || entry.id.toLowerCase().includes(query));
			}, [voiceCatalog, voiceQuery]);
			/** Load the provider's public voice catalog so Voice becomes a picker. */
			const loadVoiceCatalog = async () => {
				if (currentChannelId === "" || catalogLoading) return;
				setCatalogLoading(true);
				setCatalogError(null);
				try {
					const uiTag = typeof document === "undefined" ? "" : document.documentElement.lang.split("-")[0].toLowerCase();
					const tag = catalogLang !== "" ? catalogLang : uiTag === "ru" || uiTag === "en" ? uiTag : "";
					const result = await api.voiceCatalog({
						channel: currentChannelId,
						...tag === "" || tag === "all" ? {} : { language: tag },
						limit: 150
					});
					if (result.ok) {
						setVoiceCatalog(result.voices ?? []);
						setVoiceQuery("");
						setVoicePickerOpen(true);
					} else setCatalogError(result.message ?? "voice catalog unavailable");
				} catch (error) {
					setCatalogError(error instanceof Error ? error.message : String(error));
				} finally {
					setCatalogLoading(false);
				}
			};
			const currentPreset = (0, react.useMemo)(() => {
				if (mode === "voice_design") return channels.find((candidate) => candidate.id === designChannelId)?.preset ?? "";
				if (mode === "voice_recommend") return channels.find((candidate) => candidate.id === recommendChannelId)?.preset ?? "";
				return (modelOptions.models.find((entry) => entry.alias === model) ?? modelOptions.models.find((entry) => entry.alias === (visibleModels[0] ?? "")))?.preset ?? "";
			}, [
				mode,
				model,
				visibleModels,
				modelOptions.models,
				channels,
				designChannelId,
				recommendChannelId
			]);
			const fieldPresets = (0, react.useMemo)(() => {
				if (mode === "voice_design") return [];
				if (compareMode) {
					const presets = [];
					for (const alias of compareModels) {
						const entry = modelOptions.models.find((candidate) => candidate.alias === alias);
						if (entry !== void 0 && !presets.includes(entry.preset)) presets.push(entry.preset);
					}
					if (presets.length === 0) return [currentPreset].filter((value) => value !== "");
					return presets;
				}
				return [currentPreset].filter((value) => value !== "");
			}, [
				mode,
				compareMode,
				compareModels,
				modelOptions.models,
				currentPreset
			]);
			const globalSpecs = (0, react.useMemo)(() => globalFieldSpecs(mode, fieldPresets), [mode, fieldPresets]);
			const effectiveSpecs = (0, react.useMemo)(() => {
				if (mode !== "sfx") return globalSpecs;
				if (!(fieldPresets.length > 0 && fieldPresets.every((preset) => preset.toLowerCase() === "elevenlabs"))) return globalSpecs;
				const codec = format.trim().toLowerCase();
				if (codec === "ulaw" || codec === "alaw") return globalSpecs.filter((spec) => spec.key !== "sampleRate" && spec.key !== "bitrate");
				if (codec === "pcm") return globalSpecs.filter((spec) => spec.key !== "bitrate");
				return globalSpecs;
			}, [
				mode,
				fieldPresets,
				format,
				globalSpecs
			]);
			const groupedModels = (0, react.useMemo)(() => {
				const groups = [];
				for (const entry of modelOptions.models) {
					let group = groups.find((candidate) => candidate.channelId === entry.channelId);
					if (group === void 0) {
						group = {
							channelId: entry.channelId,
							channelName: entry.channelName,
							models: []
						};
						groups.push(group);
					}
					group.models.push({ alias: entry.alias });
				}
				return groups.map((group) => ({
					...group,
					models: group.models.filter((entry) => visibleModels.includes(entry.alias))
				})).filter((group) => group.models.length > 0);
			}, [modelOptions.models, visibleModels]);
			(0, react.useEffect)(() => {
				if (visibleModels.length > 0 && !visibleModels.includes(model)) setModel(visibleModels[0]);
			}, [visibleModels, model]);
			(0, react.useEffect)(() => {
				setCompareModels((current) => current.filter((item) => visibleModels.includes(item)));
			}, [mode, visibleModels]);
			(0, react.useEffect)(() => {
				if (!compareMode) return;
				setCompareModels((current) => {
					const valid = current.filter((item) => visibleModels.includes(item));
					const rest = visibleModels.filter((item) => !valid.includes(item));
					while (valid.length < 2 && rest.length > 0) valid.push(rest.shift());
					return valid;
				});
			}, [compareMode, visibleModels]);
			(0, react.useEffect)(() => {
				if (reuse === void 0 || reuse === null) return;
				setMode(reuse.mode);
				if (reuse.voiceId !== void 0 || reuse.voice !== void 0) setVoice(reuse.voiceId ?? reuse.voice ?? "");
				if (reuse.model !== void 0 && reuse.model !== "") setModel(reuse.model);
			}, [reuse?.nonce]);
			/** Voice-recommendation mode never generates: generation requests are always narrowed to an audio mode (never triggered at runtime). */
			const genMode = mode === "voice_recommend" ? "tts" : mode;
			/** Build the shared generation request for one model. */
			const requestOf = (modelName) => ({
				mode: genMode,
				model: modelName,
				prompt: prompt.trim(),
				saveToLibrary,
				...mode === "voice_design" && designChannelId !== "" ? { channelId: designChannelId } : {},
				...previewText.trim() !== "" ? { previewText: previewText.trim() } : {},
				...voice.trim() !== "" ? { voice: voice.trim() } : {},
				...instructions.trim() !== "" ? { instructions: instructions.trim() } : {},
				...speed.trim() !== "" ? { speed: Number(speed) } : {},
				...duration.trim() !== "" ? { duration: Number(duration) } : {},
				...lyrics.trim() !== "" ? { lyrics: lyrics.trim() } : {},
				...instrumental ? { isInstrumental: true } : {},
				...loop ? { loop: true } : {},
				...promptInfluence.trim() !== "" ? { promptInfluence: Number(promptInfluence) } : {},
				...format.trim() !== "" ? { format: format.trim() } : {},
				...emotion.trim() !== "" ? { emotion: emotion.trim() } : {},
				...vol.trim() !== "" ? { vol: Number(vol) } : {},
				...pitch.trim() !== "" ? { pitch: Number(pitch) } : {},
				...toneText.trim() !== "" ? { pronunciationTone: toneText.split("\n").map((item) => item.trim()).filter((item) => item !== "") } : {},
				...sampleRate.trim() !== "" ? { sampleRate: Number(sampleRate) } : {},
				...bitrate.trim() !== "" ? { bitrate: Number(bitrate) } : {},
				...audioChannel.trim() !== "" ? { audioChannel: Number(audioChannel) } : {},
				...subtitle ? { subtitleEnable: true } : {},
				...seed.trim() !== "" ? { seed: Number(seed) } : {},
				...steps.trim() !== "" ? { steps: Number(steps) } : {},
				...cfgScale.trim() !== "" ? { cfgScale: Number(cfgScale) } : {}
			});
			const applyResponse = (response) => {
				const generated = response.outputs ?? [];
				if ((response.resources?.length ?? 0) > 0 && saveToLibrary) {
					setSavedIds((current) => /* @__PURE__ */ new Set([...current, ...generated.map((item) => item.id)]));
					props.showToast("Saved to the library");
					props.onLibraryChanged();
				}
				if (response.note !== void 0 && response.note.trim() !== "") props.showToast(response.note);
				reload();
				return generated;
			};
			const patchTask = (taskId, fn) => {
				setTasks((current) => current.map((task) => task.id === taskId ? fn(task) : task));
			};
			/** Submit creates a task: non-blocking, more generations can be started; concurrency is controlled by the host max-concurrent-generations gate. */
			const submit = () => {
				if (prompt.trim() === "") {
					setError(tt("prompt.required"));
					return;
				}
				const isCompare = compareMode && needModel;
				const models = isCompare ? compareModels.length >= 2 ? compareModels : visibleModels.slice(0, 2) : [];
				if (isCompare && models.length < 2) {
					setError("Select at least 2 models to compare");
					return;
				}
				const singleModel = isCompare ? "" : model || visibleModels[0] || "";
				if (!isCompare && singleModel === "") {
					setError("No models available for the current mode");
					return;
				}
				setError(null);
				const taskId = `t-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
				const planModels = isCompare ? models : [singleModel];
				const plan = planModels.map((modelName) => ({
					model: modelName,
					request: {
						...requestOf(modelName),
						taskId,
						...overrideSpread(overrides[modelName] ?? {})
					}
				}));
				const task = {
					id: taskId,
					mode: genMode,
					prompt: prompt.trim(),
					kind: isCompare ? "compare" : "single",
					label: isCompare ? `Compare ${models.join(" / ")}` : singleModel,
					status: "running",
					progress: {
						done: 0,
						total: plan.length,
						current: ""
					},
					startedAt: Date.now(),
					groups: planModels.map((modelName) => ({
						model: modelName,
						state: "waiting",
						outputs: []
					}))
				};
				setTasks((current) => [task, ...current]);
				runTask(taskId, plan);
			};
			/** Run one task: launch in parallel (throttled by the host gate), write progress back; cancellable. */
			const runTask = async (taskId, plan) => {
				const controllers = [];
				taskControllers.current.set(taskId, controllers);
				const taskIsFinished = () => {
					const task = tasksRef.current.find((candidate) => candidate.id === taskId);
					if (task === void 0) return "pending";
					if (task.status === "cancelled") return "cancelled";
					return "running";
				};
				await Promise.allSettled(plan.map(async (step) => {
					const controller = new AbortController();
					controllers.push(controller);
					patchTask(taskId, (task) => ({
						...task,
						progress: {
							...task.progress,
							current: step.model
						},
						groups: task.groups.map((group) => group.model === step.model ? {
							...group,
							state: "running",
							error: void 0
						} : group)
					}));
					try {
						const response = await api.generate(step.request, controller.signal);
						if (!response.ok) throw new Error(response.message ?? "Generation failed");
						const generated = applyResponse(response);
						patchTask(taskId, (task) => ({
							...task,
							groups: task.groups.map((group) => group.model === step.model ? {
								...group,
								state: "done",
								outputs: generated
							} : group)
						}));
					} catch (err) {
						if (controller.signal.aborted === true || taskIsFinished() === "cancelled") patchTask(taskId, (task) => ({
							...task,
							groups: task.groups.map((group) => group.model === step.model ? {
								...group,
								state: "cancelled",
								error: void 0
							} : group)
						}));
						else patchTask(taskId, (task) => ({
							...task,
							groups: task.groups.map((group) => group.model === step.model ? {
								...group,
								state: "error",
								error: err instanceof Error ? err.message : String(err)
							} : group)
						}));
					} finally {
						patchTask(taskId, (task) => ({
							...task,
							progress: {
								...task.progress,
								done: task.progress.done + 1,
								current: ""
							}
						}));
					}
				}));
				taskControllers.current.delete(taskId);
				setTasks((current) => current.map((task) => {
					if (task.id !== taskId) return task;
					if (task.status === "cancelled") return {
						...task,
						finishedAt: task.finishedAt ?? Date.now()
					};
					const done = task.groups.filter((group) => group.state === "done").length;
					const failed = task.groups.filter((group) => group.state === "error").length;
					const cancelled = task.groups.filter((group) => group.state === "cancelled").length;
					if (done > 0) return {
						...task,
						status: "done",
						finishedAt: Date.now()
					};
					if (cancelled === task.groups.length) return {
						...task,
						status: "cancelled",
						finishedAt: Date.now()
					};
					return {
						...task,
						status: "failed",
						finishedAt: Date.now(),
						error: failed > 0 ? task.groups.filter((group) => group.state === "error").map((group) => `"${group.model}": ${group.error ?? ""}`).join("; ") : "Generation failed"
					};
				}));
			};
			/** Cancel a task: abort the in-flight local fetch plus the host upstream request; the remaining models are skipped. */
			const cancelTask = (taskId) => {
				for (const controller of taskControllers.current.get(taskId) ?? []) controller.abort();
				api.cancelTask(taskId);
				patchTask(taskId, (task) => ({
					...task,
					status: "cancelled",
					finishedAt: Date.now(),
					progress: {
						...task.progress,
						current: ""
					},
					groups: task.groups.map((group) => group.state === "waiting" || group.state === "running" ? {
						...group,
						state: "cancelled",
						error: void 0
					} : group)
				}));
			};
			const removeTask = (taskId) => {
				setTasks((current) => current.filter((task) => task.id !== taskId));
			};
			/** Backfill the form from history params (like the "restore" action in AI image generation): reuse config + prompt in one click.
			*  compareModelsRestore: a comparison task restores into comparison mode; overridesRestore is rebuilt from each model params diff;
			*  restoredGroups: put the history audio back into the results column as "completed tasks", ready to play/download without regenerating. */
			const restoreFromParams = (params, modeValue, singleModel, compareModelsRestore, overridesRestore, restoredGroups) => {
				const str = (key) => {
					const v = params[key];
					return typeof v === "string" && v.trim() !== "" ? v.trim() : void 0;
				};
				const num = (key) => {
					const v = params[key];
					if (typeof v === "number" && Number.isFinite(v)) return v;
					if (typeof v === "string" && v.trim() !== "") {
						const parsed = Number(v);
						return Number.isFinite(parsed) ? parsed : void 0;
					}
				};
				const bool = (key) => typeof params[key] === "boolean" ? params[key] : void 0;
				setMode(modeValue);
				const promptValue = str("prompt");
				if (promptValue !== void 0) setPromptByMode((current) => current[modeValue] === promptValue ? current : {
					...current,
					[modeValue]: promptValue
				});
				const modelValue = str("model") ?? singleModel;
				if (modelValue !== "") setModel(modelValue);
				if (compareModelsRestore !== void 0 && compareModelsRestore.length > 0) {
					setCompareModeByMode((current) => ({
						...current,
						[modeValue]: true
					}));
					setCompareModelsByMode((current) => ({
						...current,
						[modeValue]: compareModelsRestore
					}));
				} else setCompareModeByMode((current) => ({
					...current,
					[modeValue]: false
				}));
				const voiceValue = str("voice");
				if (voiceValue !== void 0) setVoice(voiceValue);
				const speedValue = num("speed");
				if (speedValue !== void 0) setSpeed(String(speedValue));
				const durationValue = num("duration");
				if (durationValue !== void 0) setDuration(String(durationValue));
				const formatValue = str("format");
				if (formatValue !== void 0) setFormat(formatValue);
				const lyricsValue = str("lyrics");
				if (lyricsValue !== void 0) setLyrics(lyricsValue);
				const instrumentalValue = bool("isInstrumental");
				if (instrumentalValue !== void 0) setInstrumental(instrumentalValue);
				const loopValue = bool("loop");
				if (loopValue !== void 0) setLoop(loopValue);
				const influenceValue = num("promptInfluence");
				if (influenceValue !== void 0) setPromptInfluence(String(influenceValue));
				const emotionValue = str("emotion");
				if (emotionValue !== void 0) setEmotion(emotionValue);
				const volValue = num("vol");
				if (volValue !== void 0) setVol(String(volValue));
				const pitchValue = num("pitch");
				if (pitchValue !== void 0) setPitch(String(pitchValue));
				const instructionsValue = str("instructions");
				if (instructionsValue !== void 0) setInstructions(instructionsValue);
				if (Array.isArray(params.pronunciationTone)) setToneText(params.pronunciationTone.filter((item) => typeof item === "string").join("\n"));
				const sampleRateValue = num("sampleRate");
				if (sampleRateValue !== void 0) setSampleRate(String(sampleRateValue));
				const bitrateValue = num("bitrate");
				if (bitrateValue !== void 0) setBitrate(String(bitrateValue));
				const channelValue = num("audioChannel");
				if (channelValue !== void 0) setAudioChannel(String(channelValue));
				const subtitleValue = bool("subtitleEnable");
				if (subtitleValue !== void 0) setSubtitle(subtitleValue);
				const seedValue = num("seed");
				if (seedValue !== void 0) setSeed(String(seedValue));
				const stepsValue = num("steps");
				if (stepsValue !== void 0) setSteps(String(stepsValue));
				const cfgValue = num("cfgScale");
				if (cfgValue !== void 0) setCfgScale(String(cfgValue));
				const previewValue = str("previewText");
				if (previewValue !== void 0) setPreviewText(previewValue);
				else if (modeValue === "voice_design") setPreviewText("");
				const channelIdValue = str("channelId");
				if (channelIdValue !== void 0 && modeValue === "voice_design") setDesignChannelId(channelIdValue);
				setOverrides(overridesRestore ?? {});
				if (restoredGroups !== void 0 && restoredGroups.length > 0) {
					const now = Date.now();
					const total = restoredGroups.reduce((sum, group) => sum + group.audio.length, 0);
					const restoredTask = {
						id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
						mode: modeValue,
						kind: restoredGroups.length > 1 ? "compare" : "single",
						prompt: promptValue ?? "",
						label: restoredGroups.length > 1 ? `Compare ${restoredGroups.map((group) => group.model).join(" / ")}` : restoredGroups[0].model,
						status: "done",
						progress: {
							done: total,
							total,
							current: ""
						},
						startedAt: now,
						finishedAt: now,
						groups: restoredGroups.map((group) => ({
							model: group.model,
							state: "done",
							outputs: group.audio
						}))
					};
					setTasks((current) => [restoredTask, ...current]);
				}
				props.showToast(restoredGroups !== void 0 && restoredGroups.length > 0 ? "Config and audio restored (history results are back in the middle column)" : "The generation config was restored; you can generate again right away");
			};
			/** History audio reference → audio object usable by result cards (reuses the same-origin URL, no regeneration). */
			const historyAudioToGenerated = (entryId, refs) => refs.map((ref, index) => ({
				id: `${entryId}-${index}`,
				file: "",
				b64: "",
				mime: ref.mime,
				bytes: 0,
				url: ref.url,
				...ref.voiceId === void 0 ? {} : { voiceId: ref.voiceId }
			}));
			/** Rebuild per-model overrides from comparison history entries: the first entry is the global baseline; fields where other entries differ become overrides. */
			const overridesOfCompare = (models) => {
				const base = models[0]?.entry.params ?? {};
				const out = {};
				for (const item of models.slice(1)) {
					const params = item.entry.params ?? {};
					const diff = {};
					for (const [key, value] of Object.entries(params)) {
						if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") continue;
						if (key === "taskId" || key === "upstream") continue;
						if (typeof base[key] === typeof value && String(base[key]) === String(value)) continue;
						diff[key] = String(value);
					}
					if (Object.keys(diff).length > 0) out[item.model] = diff;
				}
				return out;
			};
			/** Call host enhancement (agent default model); preview the result before applying it. */
			const runEnhance = async () => {
				if (prompt.trim() === "") {
					setError("Enter text/prompt first, then click Enhance");
					return;
				}
				setEnhancing(true);
				setError(null);
				try {
					const result = await api.enhancePrompt(prompt.trim(), mode);
					if (result.ok !== true || result.enhanced === void 0 || result.enhanced.trim() === "") {
						setError(result.message ?? "Enhancement failed; retry later");
						return;
					}
					setEnhancePreview(result.enhanced.trim());
				} catch (err) {
					setError(err instanceof Error ? err.message : String(err));
				} finally {
					setEnhancing(false);
				}
			};
			/** Delete history records (a comparison task card deletes every model entry of that task). */
			const deleteHistoryEntries = async (ids) => {
				try {
					for (const id of ids) await api.removeHistory(id);
				} catch {}
				reload();
			};
			const openSaveDialog = (files, context) => {
				setSaveDialog({
					files,
					context
				});
			};
			/** Render one form control from the field spec (channel/mode aware: the field set comes from globalSpecs). */
			const renderField = (spec) => {
				const common = {
					className: audio_panel_module_css_default.input,
					disabled: false
				};
				switch (spec.key) {
					case "voice": {
						const catalogAvailable = currentPreset === "custom" || currentPreset === "openai" || currentPreset === "";
						return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: audio_panel_module_css_default.label,
							title: spec.hint,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									style: {
										display: "flex",
										gap: "6px",
										alignItems: "center"
									},
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										className: audio_panel_module_css_default.input,
										list: "audiogen-voice-catalog",
										value: voice,
										onChange: (event) => setVoice(event.target.value),
										placeholder: currentPreset === "minimax" ? "male-qn-qingse / female-shaonv" : "provider default / voice id",
										style: { flex: 1 }
									}), catalogAvailable ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: audio_panel_module_css_default.ghostButton,
										onClick: () => {
											if (voiceCatalog.length > 0) {
												setVoiceQuery("");
												setVoicePickerOpen((open) => !open);
											} else loadVoiceCatalog();
										},
										disabled: catalogLoading,
										title: "Load the provider's public voice list (Fish Audio) and pick from it",
										children: catalogLoading ? "…" : voicePickerOpen ? "Hide voices" : voiceCatalog.length > 0 ? `Voices (${voiceCatalog.length})` : "Load voices"
									}) : null]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									style: {
										display: "flex",
										gap: "6px",
										alignItems: "center"
									},
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
										className: audio_panel_module_css_default.input,
										value: catalogLang,
										onChange: (event) => setCatalogLang(event.target.value),
										title: "Language filter for the voice catalog",
										style: { width: "auto" },
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: "",
												children: "Auto"
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: "ru",
												children: "Русский"
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: "en",
												children: "English"
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: "all",
												children: "All languages"
											})
										]
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: audio_panel_module_css_default.hint,
										children: voiceCatalog.length === 0 ? "Empty field = provider default" : `${voiceCatalog.length} voices loaded`
									})]
								}),
								voicePickerOpen && voiceCatalog.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: audio_panel_module_css_default.voicePicker,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: audio_panel_module_css_default.voiceSearchRow,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
											className: audio_panel_module_css_default.input,
											value: voiceQuery,
											autoFocus: true,
											placeholder: "Search voices…",
											onChange: (event) => setVoiceQuery(event.target.value),
											onKeyDown: (event) => {
												if (event.key === "Escape") setVoicePickerOpen(false);
											}
										})
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: audio_panel_module_css_default.voiceOptions,
										role: "listbox",
										"aria-label": "Provider voices",
										children: filteredVoices.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
											className: audio_panel_module_css_default.hint,
											style: { padding: "8px" },
											children: [
												"No voice matches “",
												voiceQuery,
												"”."
											]
										}) : filteredVoices.map((entry) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
											type: "button",
											role: "option",
											"aria-selected": entry.id === voice,
											"data-active": entry.id === voice ? "true" : void 0,
											className: audio_panel_module_css_default.voiceOption,
											title: entry.id,
											onClick: () => {
												setVoice(entry.id);
												setVoicePickerOpen(false);
											},
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: audio_panel_module_css_default.voiceTitle,
												children: entry.title
											}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: audio_panel_module_css_default.voiceMeta,
												children: [entry.gender, entry.languages.slice(0, 2).join("/")].filter((part) => part !== "").join(" · ")
											})]
										}, entry.id))
									})]
								}) : null,
								catalogError === null ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: audio_panel_module_css_default.hint,
									children: catalogError
								})
							]
						}, spec.key);
					}
					case "instructions": return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: audio_panel_module_css_default.label,
						title: spec.hint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							className: audio_panel_module_css_default.input,
							value: instructions,
							onChange: (event) => setInstructions(event.target.value),
							placeholder: spec.placeholder
						})]
					}, spec.key);
					case "speed": return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: audio_panel_module_css_default.label,
						title: spec.hint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							className: audio_panel_module_css_default.input,
							type: "number",
							step: spec.step ?? .1,
							min: spec.min,
							max: spec.max,
							value: speed,
							onChange: (event) => setSpeed(event.target.value),
							placeholder: spec.placeholder
						})]
					}, spec.key);
					case "duration": return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: audio_panel_module_css_default.label,
						title: spec.hint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							className: audio_panel_module_css_default.input,
							type: "number",
							step: spec.step ?? 1,
							min: spec.min,
							max: spec.max,
							value: duration,
							onChange: (event) => setDuration(event.target.value),
							placeholder: spec.placeholder
						})]
					}, spec.key);
					case "format": return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: audio_panel_module_css_default.label,
						title: spec.hint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
							className: audio_panel_module_css_default.input,
							value: format,
							onChange: (event) => setFormat(event.target.value),
							children: (spec.options ?? [
								"mp3",
								"wav",
								"pcm"
							]).map((option) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
								value: option,
								children: option
							}, option))
						})]
					}, spec.key);
					case "lyrics": return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: audio_panel_module_css_default.label,
						title: spec.hint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
							className: audio_panel_module_css_default.textarea,
							disabled: instrumental,
							value: lyrics,
							onChange: (event) => setLyrics(event.target.value),
							placeholder: instrumental ? "No lyrics needed in instrumental mode" : "First stanza…\n\nSecond stanza…"
						})]
					}, spec.key);
					case "instrumental": return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: audio_panel_module_css_default.label,
						title: spec.hint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: audio_panel_module_css_default.radioGroup,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: audio_panel_module_css_default.radioOption,
								"data-active": instrumental ? "true" : "false",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									type: "radio",
									name: "instrumental",
									checked: instrumental,
									onChange: () => setInstrumental(true)
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "Yes" })]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: audio_panel_module_css_default.radioOption,
								"data-active": instrumental ? "false" : "true",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									type: "radio",
									name: "instrumental",
									checked: !instrumental,
									onChange: () => setInstrumental(false)
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "No" })]
							})]
						})]
					}, spec.key);
					case "sampleRate": return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: audio_panel_module_css_default.label,
						title: spec.hint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
							className: audio_panel_module_css_default.input,
							value: sampleRate,
							onChange: (event) => setSampleRate(event.target.value),
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
								value: "",
								children: spec.placeholder ?? "Default"
							}), (spec.options ?? []).map((option) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
								value: option,
								children: option
							}, option))]
						})]
					}, spec.key);
					case "bitrate": return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: audio_panel_module_css_default.label,
						title: spec.hint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
							className: audio_panel_module_css_default.input,
							value: bitrate,
							onChange: (event) => setBitrate(event.target.value),
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
								value: "",
								children: spec.placeholder ?? "Default"
							}), (spec.options ?? []).map((option) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
								value: option,
								children: option
							}, option))]
						})]
					}, spec.key);
					case "audioChannel": return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: audio_panel_module_css_default.label,
						title: spec.hint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
							className: audio_panel_module_css_default.input,
							value: audioChannel,
							onChange: (event) => setAudioChannel(event.target.value),
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: "",
									children: "Default (1)"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: "1",
									children: "1"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: "2",
									children: "2"
								})
							]
						})]
					}, spec.key);
					case "emotion": return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: audio_panel_module_css_default.label,
						title: spec.hint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							className: audio_panel_module_css_default.input,
							value: emotion,
							onChange: (event) => setEmotion(event.target.value),
							placeholder: spec.placeholder
						})]
					}, spec.key);
					case "vol": return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: audio_panel_module_css_default.label,
						title: spec.hint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							className: audio_panel_module_css_default.input,
							type: "number",
							min: spec.min,
							max: spec.max,
							step: spec.step ?? .5,
							value: vol,
							onChange: (event) => setVol(event.target.value),
							placeholder: spec.placeholder
						})]
					}, spec.key);
					case "pitch": return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: audio_panel_module_css_default.label,
						title: spec.hint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							className: audio_panel_module_css_default.input,
							type: "number",
							min: spec.min,
							max: spec.max,
							value: pitch,
							onChange: (event) => setPitch(event.target.value),
							placeholder: spec.placeholder
						})]
					}, spec.key);
					case "toneText": return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: audio_panel_module_css_default.label,
						title: spec.hint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
							className: audio_panel_module_css_default.textarea,
							value: toneText,
							onChange: (event) => setToneText(event.target.value),
							placeholder: spec.placeholder
						})]
					}, spec.key);
					case "subtitle": return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: audio_panel_module_css_default.checkbox,
						title: spec.hint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: subtitle,
							onChange: (event) => setSubtitle(event.target.checked)
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label })]
					}, spec.key);
					case "loop": return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: audio_panel_module_css_default.label,
						title: spec.hint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: audio_panel_module_css_default.radioGroup,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: audio_panel_module_css_default.radioOption,
								"data-active": loop ? "true" : "false",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									type: "radio",
									name: "loop",
									checked: loop,
									onChange: () => setLoop(true)
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "Yes" })]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: audio_panel_module_css_default.radioOption,
								"data-active": loop ? "false" : "true",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									type: "radio",
									name: "loop",
									checked: !loop,
									onChange: () => setLoop(false)
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "No" })]
							})]
						})]
					}, spec.key);
					case "promptInfluence": return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: audio_panel_module_css_default.label,
						title: spec.hint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							className: audio_panel_module_css_default.input,
							type: "number",
							step: spec.step ?? .1,
							min: spec.min,
							max: spec.max,
							value: promptInfluence,
							onChange: (event) => setPromptInfluence(event.target.value),
							placeholder: spec.placeholder
						})]
					}, spec.key);
					case "seed":
					case "steps":
					case "cfgScale": {
						const value = spec.key === "seed" ? seed : spec.key === "steps" ? steps : cfgScale;
						const setter = spec.key === "seed" ? setSeed : spec.key === "steps" ? setSteps : setCfgScale;
						return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
							className: audio_panel_module_css_default.label,
							title: spec.hint,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								...common,
								type: "number",
								step: spec.step ?? 1,
								min: spec.min,
								max: spec.max,
								value: String(value),
								placeholder: spec.placeholder,
								onChange: (event) => setter(event.target.value)
							})]
						}, spec.key);
					}
					default: return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: spec.label }, spec.key);
				}
			};
			const onDialogSaved = (entry) => {
				if (saveDialog !== null) setSavedIds((current) => /* @__PURE__ */ new Set([...current, ...saveDialog.files.map((file) => file.id)]));
				setSaveDialog(null);
				props.showToast(`Saved "${entry.name}"`);
				props.onLibraryChanged();
			};
			/** One result card (single mode shares it with the compare groups). */
			const renderAudioCard = (audio, index, label, contextModel) => {
				const saved = savedIds.has(audio.id);
				return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: audio_panel_module_css_default.audioCard,
					"data-saved": saved ? "true" : "false",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: audio_panel_module_css_default.audioCardHead,
							children: [
								audio.voiceId !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: audio_panel_module_css_default.voiceIdChip,
									title: "New voice ID",
									children: ["New voice ", audio.voiceId]
								}) : null,
								saved ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: audio_panel_module_css_default.savedChip,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(CheckIcon, {}), " In library"]
								}) : null,
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: audio_panel_module_css_default.audioCardIndex,
									children: ["#", index + 1]
								})
							]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(AudioPlayer, {
							src: srcOf(audio),
							itemKey: `${label}-${audio.id}`
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: audio_panel_module_css_default.audioCardActions,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("a", {
								className: audio_panel_module_css_default.ghostButton,
								href: srcOf(audio),
								download: `generated-${index + 1}.${audio.mime.split("/")[1]?.replace("mpeg", "mp3") ?? "mp3"}`,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(DownloadIcon, {}), " Download"]
							}), saved ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
								type: "button",
								className: audio_panel_module_css_default.ghostButton,
								onClick: () => props.showToast("This audio is already in the library"),
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(CheckIcon, {}), " In library"]
							}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
								type: "button",
								className: audio_panel_module_css_default.ghostButton,
								onClick: () => openSaveDialog([audio], {
									mode: genMode,
									prompt: prompt.trim(),
									...voice.trim() !== "" ? { voice: voice.trim() } : {},
									...instructions.trim() !== "" ? { instructions: instructions.trim() } : {},
									...audio.voiceId === void 0 ? {} : { voiceId: audio.voiceId },
									...contextModel !== "" ? { model: contextModel } : {},
									...channels.length > 0 ? { channel: channels.find((candidate) => candidate.id === (mode === "voice_design" ? designChannelId : modelOptions.defaultChannelId))?.name ?? channels[0]?.name ?? "" } : {},
									params: requestOf(contextModel)
								}),
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(StarIcon, {}), " Add to library"]
							})]
						})
					]
				}, `${label}-${audio.id}`);
			};
			(0, react.useMemo)(() => {
				if (mode === "tts") return tt("mode.tts");
				if (mode === "music") return tt("mode.music");
				if (mode === "sfx") return tt("mode.sfx");
				return tt("mode.voiceDesign");
			}, [mode]);
			/** History: aggregate by taskId into two entry kinds, "single entry / comparison task card". */
			const historyItems = (0, react.useMemo)(() => {
				const taskCounts = /* @__PURE__ */ new Map();
				for (const entry of entries) {
					const taskId = taskIdOf(entry);
					if (taskId !== "") taskCounts.set(taskId, (taskCounts.get(taskId) ?? 0) + 1);
				}
				const merged = [];
				const byTask = /* @__PURE__ */ new Map();
				for (const entry of entries) {
					const taskId = taskIdOf(entry);
					if (taskId !== "" && (taskCounts.get(taskId) ?? 0) > 1) {
						const existing = byTask.get(taskId);
						if (existing !== void 0) {
							existing.models.push({
								model: entry.model,
								...entry.channel === void 0 ? {} : { channel: entry.channel },
								entry
							});
							if (entry.createdAt > existing.createdAt) existing.createdAt = entry.createdAt;
							continue;
						}
						const item = {
							key: taskId,
							kind: "compare",
							mode: entry.mode,
							prompt: entry.prompt,
							createdAt: entry.createdAt,
							entry,
							models: [{
								model: entry.model,
								...entry.channel === void 0 ? {} : { channel: entry.channel },
								entry
							}]
						};
						byTask.set(taskId, item);
						merged.push(item);
						continue;
					}
					merged.push({
						key: entry.id,
						kind: "single",
						mode: entry.mode,
						prompt: entry.prompt,
						createdAt: entry.createdAt,
						entry,
						models: []
					});
				}
				return merged.sort((left, right) => right.createdAt - left.createdAt);
			}, [entries]);
			const needModel = mode !== "voice_design" && mode !== "voice_recommend";
			const runningCount = tasks.filter((task) => task.status === "running").length;
			/** The results column shows only tasks of the current mode (the history panel is already grouped by mode). */
			const visibleTasks = (0, react.useMemo)(() => tasks.filter((task) => task.mode === mode), [tasks, mode]);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: audio_panel_module_css_default.studio,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: audio_panel_module_css_default.formCol,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: audio_panel_module_css_default.modeRow,
								children: [
									["tts", "🎙️"],
									["music", "🎵"],
									["sfx", "🔊"],
									["voice_design", "🎨"],
									["voice_recommend", "🎤"]
								].map(([item, icon]) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
									type: "button",
									className: audio_panel_module_css_default.modeButton,
									"data-active": mode === item ? "true" : "false",
									onClick: () => setMode(item),
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: audio_panel_module_css_default.modeIcon,
										children: icon
									}), modeLabelOf(item)]
								}, item))
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: audio_panel_module_css_default.formSection,
								children: "Input"
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: audio_panel_module_css_default.label,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: mode === "voice_design" ? "Voice description" : mode === "voice_recommend" ? "Voice requirement" : mode === "tts" ? "Text" : "Prompt" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
									className: audio_panel_module_css_default.textarea,
									value: prompt,
									onChange: (event) => setPrompt(event.target.value),
									placeholder: mode === "voice_recommend" ? "Describe the voice you want, e.g. clear, sweet 17-year-old female voice for a lively heroine, British accent…" : tt("prompt.placeholder")
								})]
							}),
							mode !== "voice_recommend" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: audio_panel_module_css_default.enhanceActionsRow,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: audio_panel_module_css_default.ghostButton,
									disabled: enhancing,
									onClick: () => void runEnhance(),
									children: enhancing ? "Enhancing…" : "✨ Enhance prompt"
								})
							}) : null,
							enhancePreview !== null && mode !== "voice_recommend" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: audio_panel_module_css_default.enhanceCard,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: audio_panel_module_css_default.enhanceCardHead,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("strong", { children: [
										"Enhanced result (",
										modeLabelOf(mode),
										")"
									] }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: audio_panel_module_css_default.enhanceActions,
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
												type: "button",
												className: audio_panel_module_css_default.ghostButton,
												onClick: () => {
													setPrompt(enhancePreview);
													setEnhancePreview(null);
													props.showToast("Enhanced result applied");
												},
												children: "Apply"
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
												type: "button",
												className: audio_panel_module_css_default.ghostButton,
												disabled: enhancing,
												onClick: () => void runEnhance(),
												children: "Regenerate"
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
												type: "button",
												className: audio_panel_module_css_default.ghostButton,
												onClick: () => setEnhancePreview(null),
												children: "Discard"
											})
										]
									})]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
									className: audio_panel_module_css_default.textarea,
									value: enhancePreview,
									readOnly: true
								})]
							}) : null,
							mode === "voice_design" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: audio_panel_module_css_default.label,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "Vendor / Channel" }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
										className: audio_panel_module_css_default.input,
										value: designChannelId,
										onChange: (event) => setDesignChannelId(event.target.value),
										children: [channels.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
											value: "",
											children: "(no channel configured yet)"
										}) : null, channels.map((candidate) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("option", {
											value: candidate.id,
											children: [
												candidate.name,
												" (",
												candidate.preset === "minimax" ? "MiniMax" : candidate.preset === "elevenlabs" ? "ElevenLabs" : candidate.preset || "Custom",
												")"
											]
										}, candidate.id))]
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: audio_panel_module_css_default.hint,
									children: "MiniMax: /v1/voice_design; ElevenLabs: /v1/text-to-voice/design (preview text 100-1000 characters; shorter text is auto-generated)"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: audio_panel_module_css_default.label,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "Preview text" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										className: audio_panel_module_css_default.input,
										value: previewText,
										onChange: (event) => setPreviewText(event.target.value),
										placeholder: "Hello, this is a preview of the newly designed voice."
									})]
								})
							] }) : mode === "voice_recommend" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: audio_panel_module_css_default.label,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "Vendor / Channel" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
										className: audio_panel_module_css_default.input,
										value: recommendChannelId,
										onChange: (event) => setRecommendChannelId(event.target.value),
										children: channels.map((channel) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
											value: channel.id,
											children: channel.name
										}, channel.id))
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: audio_panel_module_css_default.label,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "Number of recommendations" }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
										className: audio_panel_module_css_default.input,
										value: String(recommendTopK),
										onChange: (event) => setRecommendTopK(Number(event.target.value)),
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: "3",
												children: "3 items"
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: "5",
												children: "5 items"
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: "8",
												children: "8 items"
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: "10",
												children: "10 items"
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: audio_panel_module_css_default.hint,
									children: "Picked from the requirement description: the candidates are every voice available in the channel (language/accent and similar are naturally constrained by the description); results are recorded under \"Recommendation records\" on the right"
								})
							] }) : null,
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: audio_panel_module_css_default.formSection,
								children: "Model"
							}),
							needModel ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: audio_panel_module_css_default.checkbox,
								title: "Select several models and generate with the same parameters one by one to compare results",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: compareMode,
									onChange: (event) => setCompareMode(event.target.checked)
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "Model comparison (same parameters, several models)" })]
							}) : null,
							needModel ? compareMode ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: audio_panel_module_css_default.compareBox,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: audio_panel_module_css_default.label,
										children: "Comparison models (2 to 4)"
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: audio_panel_module_css_default.compareChips,
										children: [visibleModels.map((item) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: audio_panel_module_css_default.compareChip,
											"data-active": compareModels.includes(item) ? "true" : "false",
											onClick: () => setCompareModels((current) => current.includes(item) ? current.filter((candidate) => candidate !== item) : current.length < 4 ? [...current, item] : current),
											children: item
										}, item)), visibleModels.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
											className: audio_panel_module_css_default.hint,
											children: "No models available for the current mode"
										}) : null]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("details", {
										className: audio_panel_module_css_default.advanced,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("summary", { children: "Per-model parameter overrides (default auto: inherit the same config above)" }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: audio_panel_module_css_default.overrideTable,
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
												className: audio_panel_module_css_default.overrideRow,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: `${audio_panel_module_css_default.overrideCell} ${audio_panel_module_css_default.overrideCellHead}` }), compareModels.map((item) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: `${audio_panel_module_css_default.overrideCell} ${audio_panel_module_css_default.overrideCellHead}`,
													children: item
												}, item))]
											}), overrideRowSpecs(mode).map((row) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
												className: audio_panel_module_css_default.overrideRow,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
													className: audio_panel_module_css_default.overrideCell,
													title: `${row.hint ?? ""}${row.presets.length < 3 ? ` (applies to: ${row.presets.map(presetLabel).join("/")})` : ""}`,
													children: [row.label, row.presets.length < 3 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
														className: audio_panel_module_css_default.overrideOnly,
														children: [" only ", row.presets.map(presetLabel).join("/")]
													}) : null]
												}), compareModels.map((item) => {
													const entry = modelOptions.models.find((candidate) => candidate.alias === item);
													if (!(entry !== void 0 && row.presets.includes(entry.preset))) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: audio_panel_module_css_default.overrideCell,
														children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
															className: audio_panel_module_css_default.overrideDash,
															children: "—"
														})
													}, item);
													const value = overrides[item]?.[row.key] ?? "";
													return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: audio_panel_module_css_default.overrideCell,
														children: row.type === "select" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
															className: audio_panel_module_css_default.input,
															value,
															onChange: (event) => {
																setOverrides((current) => ({
																	...current,
																	[item]: {
																		...current[item] ?? {},
																		[row.key]: event.target.value
																	}
																}));
															},
															children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
																value: "",
																children: "Auto"
															}), (fieldOptionsFor(row.key, entry.preset, mode) ?? row.options ?? []).map((option) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
																value: option,
																children: option
															}, option))]
														}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
															className: audio_panel_module_css_default.input,
															type: row.type === "number" ? "number" : "text",
															value,
															placeholder: row.placeholder ?? "Auto",
															onChange: (event) => {
																setOverrides((current) => ({
																	...current,
																	[item]: {
																		...current[item] ?? {},
																		[row.key]: event.target.value
																	}
																}));
															}
														})
													}, item);
												})]
											}, row.key))]
										})]
									})
								]
							}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: audio_panel_module_css_default.label,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: tt("model.label") }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
									className: audio_panel_module_css_default.input,
									value: model,
									onChange: (event) => setModel(event.target.value),
									children: [visibleModels.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "",
										children: "(no models available for the current mode)"
									}) : null, groupedModels.map((group) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("optgroup", {
										label: group.channelName,
										children: group.models.map((item) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
											value: item.alias,
											children: /^stable-audio-/i.test(item.alias) ? `${item.alias} · Music/SFX` : item.alias
										}, item.alias))
									}, group.channelId))]
								})]
							}) : null,
							effectiveSpecs.some((spec) => spec.advanced !== true) ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: audio_panel_module_css_default.formSection,
								children: "Generation parameters"
							}) : null,
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: audio_panel_module_css_default.formFields,
								children: effectiveSpecs.filter((spec) => spec.advanced !== true).map((spec) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: spec.key === "lyrics" || spec.key === "toneText" ? audio_panel_module_css_default.fieldFull : audio_panel_module_css_default.fieldCell,
									children: renderField(spec)
								}, spec.key))
							}),
							mode === "tts" && effectiveSpecs.some((spec) => spec.advanced === true) ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("details", {
								className: audio_panel_module_css_default.advanced,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("summary", { children: "MiniMax advanced parameters" }), effectiveSpecs.filter((spec) => spec.advanced === true).map((spec) => renderField(spec))]
							}) : null,
							mode !== "voice_recommend" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: audio_panel_module_css_default.checkbox,
								title: "Automatically save to the library after generation; you can also enable auto-save for everything in Settings",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: saveToLibrary,
									onChange: (event) => setSaveToLibrary(event.target.checked)
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "Save to the library after generation" })]
							}) : null,
							!connected && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("p", {
								className: audio_panel_module_css_default.hint,
								children: [
									tt("config.missing"),
									" ",
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: audio_panel_module_css_default.ghostButton,
										onClick: () => {
											scope.load();
										},
										children: tt("config.retry")
									})
								]
							}),
							mode === "voice_recommend" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: audio_panel_module_css_default.generate,
								disabled: !connected || recommending,
								onClick: () => void recommendVoice(),
								children: recommending ? "AI recommending…" : "✨ AI recommend voices"
							}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: audio_panel_module_css_default.generate,
								disabled: !connected || (compareMode && needModel ? compareModels.length < 2 : needModel && visibleModels.length === 0),
								onClick: submit,
								children: compareMode && needModel ? "Generate comparison" : tt("generate")
							}),
							runningCount > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("p", {
								className: audio_panel_module_css_default.hint,
								children: [
									"Running tasks: ",
									runningCount,
									" (adjust the concurrency cap in Settings → Plugins → AI Audio)"
								]
							}) : null
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: audio_panel_module_css_default.resultCol,
						children: mode === "voice_recommend" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
							recommendError !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: audio_panel_module_css_default.error,
								children: recommendError
							}) : null,
							recommending ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: audio_panel_module_css_default.resultEmpty,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: audio_panel_module_css_default.resultEmptyIcon,
									children: "🎤"
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: "Asking the model to pick from the candidate voices… (about 10-45 s; the result is recorded on the right)" })]
							}) : null,
							!recommending && recommendResult !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: audio_panel_module_css_default.taskList,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: audio_panel_module_css_default.taskCard,
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: audio_panel_module_css_default.taskHead,
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: audio_panel_module_css_default.resultModeChip,
												children: "Voice recommendation"
											}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: audio_panel_module_css_default.taskLabel,
												title: recommendResult.requirement,
												children: recommendResult.requirement
											})]
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: audio_panel_module_css_default.historyMeta,
											children: [
												recommendResult.channel,
												" · candidate pool ",
												recommendResult.candidateCount,
												" voices · ",
												recommendResult.voices.length,
												" recommendations"
											]
										}),
										recommendResult.voices.map((voice, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: audio_panel_module_css_default.recVoiceRow,
											children: [
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: audio_panel_module_css_default.recRank,
													children: index + 1
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
													className: audio_panel_module_css_default.recVoiceBody,
													children: [
														/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
															className: audio_panel_module_css_default.recVoiceHead,
															children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", {
																className: audio_panel_module_css_default.recVoiceName,
																title: voice.name,
																children: voice.name
															})
														}),
														voice.reason === "" ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
															className: audio_panel_module_css_default.recReason,
															children: voice.reason
														}),
														/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
															className: audio_panel_module_css_default.historyMeta,
															children: [
																"ID: ",
																voice.voice_id,
																voice.language === void 0 ? "" : ` · ${voice.language}`,
																voice.locale === void 0 ? "" : ` · ${voice.locale}`,
																voice.accent === void 0 ? "" : ` · ${voice.accent}`,
																voice.gender === void 0 ? "" : ` · ${voice.gender}`,
																voice.age === void 0 ? "" : ` · ${voice.age}`,
																voice.use_case === void 0 ? "" : ` · ${voice.use_case}`
															]
														}),
														voice.descriptive === void 0 && (voice.labels === void 0 || Object.keys(voice.labels).length === 0) ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
															className: audio_panel_module_css_default.historyMeta,
															children: [voice.descriptive !== void 0 ? `descriptive label: ${voice.descriptive}` : "", voice.labels !== void 0 ? Object.entries(voice.labels).filter(([key]) => key !== "description" && key !== "descriptive").map(([key, value]) => `${key === "use_case" ? "use case" : key === "accent" ? "accent" : key === "gender" ? "gender" : key === "age" ? "age" : key}: ${value}`).join(" · ") : ""]
														}),
														voice.description === void 0 || voice.description === "" ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
															className: audio_panel_module_css_default.recDescription,
															children: voice.description
														}),
														voice.preview_url === void 0 || voice.preview_url === "" ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AudioPlayer, {
															src: voice.preview_url,
															compact: true
														})
													]
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
													type: "button",
													className: audio_panel_module_css_default.ghostButton,
													onClick: () => reuseRecommendVoice(voice.voice_id, recommendResult.channelId),
													children: "Generate with this voice"
												})
											]
										}, `${voice.source}:${voice.voice_id}`))
									]
								})
							}) : null,
							!recommending && recommendResult === null ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: audio_panel_module_css_default.resultEmpty,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: audio_panel_module_css_default.resultEmptyIcon,
										children: "🎤"
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: "Describe the voice you want on the left, then click \"✨ AI recommend voices\"" }),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
										className: audio_panel_module_css_default.resultEmptyHint,
										children: "The model picks the best-matching top-k voices from that channel candidate pool; every recommendation is recorded under \"Recommendation records\" on the right"
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: audio_panel_module_css_default.ghostButton,
										onClick: () => setPrompt("clear, sweet 17-year-old female voice for a lively heroine, British accent"),
										children: "Fill in an example requirement"
									})
								]
							}) : null
						] }) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [error !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: audio_panel_module_css_default.error,
							children: error
						}) : null, visibleTasks.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: audio_panel_module_css_default.resultEmpty,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: audio_panel_module_css_default.resultEmptyIcon,
									children: "🎵"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: tt("result.empty") }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: audio_panel_module_css_default.resultEmptyHint,
									children: "Click \"Start generating\" to create a task; several can run at once; tick \"Model comparison\" to generate the same parameters with several models"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: audio_panel_module_css_default.ghostButton,
									onClick: () => {
										setPrompt({
											tts: "Are we happy today? (laughs) Of course we are! Let us go for a walk in the park.",
											music: "Cinematic orchestral piece with a clear \"before/after\" transition at 1:00, starting minimalist piano + strings, then full orchestra entrance with timpani and brass at the 1-minute mark.",
											sfx: "Futuristic UI notification: crisp and short, with a light echo and airiness.",
											voice_design: "A narrator telling a suspense story: low, magnetic voice, varying pace, building a tense, mysterious atmosphere."
										}[mode] ?? "");
									},
									children: "Fill in an example prompt"
								})
							]
						}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: audio_panel_module_css_default.taskList,
							children: visibleTasks.map((task) => {
								const elapsed = task.finishedAt !== void 0 ? Math.round((task.finishedAt - task.startedAt) / 1e3) : Math.round((Date.now() - task.startedAt) / 1e3);
								const statusText = task.status === "running" ? `Generating ${task.progress.done}/${task.progress.total}${task.progress.current !== "" ? ` · ${task.progress.current}` : ""} · ${elapsed}s` : task.status === "done" ? `Completed · ${task.groups.reduce((sum, group) => sum + group.outputs.length, 0)} file(s) · ${elapsed}s` : task.status === "cancelled" ? "Cancelled" : "Failed";
								return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: audio_panel_module_css_default.taskCard,
									"data-state": task.status,
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: audio_panel_module_css_default.taskHead,
											children: [
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: audio_panel_module_css_default.resultModeChip,
													children: task.mode
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: audio_panel_module_css_default.taskLabel,
													title: task.prompt,
													children: task.label
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: audio_panel_module_css_default.taskStatus,
													"data-state": task.status,
													children: statusText
												}),
												task.status === "running" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: audio_panel_module_css_default.taskBar,
													children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("i", { style: { width: `${task.progress.total > 0 ? Math.round(task.progress.done / task.progress.total * 100) : 0}%` } })
												}) : null,
												/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
													className: audio_panel_module_css_default.taskActions,
													children: [task.status === "running" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
														type: "button",
														className: audio_panel_module_css_default.ghostButton,
														onClick: () => cancelTask(task.id),
														children: "Cancel"
													}) : null, /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
														type: "button",
														className: audio_panel_module_css_default.ghostButton,
														onClick: () => removeTask(task.id),
														children: "Remove"
													})]
												})
											]
										}),
										task.error !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
											className: audio_panel_module_css_default.hint,
											"data-error": true,
											children: task.error
										}) : null,
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: audio_panel_module_css_default.compareBoard,
											children: task.groups.map((group) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
												className: audio_panel_module_css_default.compareGroup,
												"data-state": group.state,
												children: [
													/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
														className: audio_panel_module_css_default.compareGroupHead,
														children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
															className: audio_panel_module_css_default.compareModelName,
															children: group.model
														}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
															className: audio_panel_module_css_default.compareState,
															children: group.state === "waiting" ? "Waiting…" : group.state === "running" ? "Generating…" : group.state === "done" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(CheckIcon, {}), " Completed"] }) : group.state === "cancelled" ? "Cancelled" : "Failed"
														})]
													}),
													group.state === "error" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
														className: audio_panel_module_css_default.hint,
														"data-error": true,
														children: group.error
													}) : null,
													group.outputs.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
														className: audio_panel_module_css_default.audioList,
														children: group.outputs.map((audio, index) => renderAudioCard(audio, index, group.model, group.model))
													}) : null
												]
											}, group.model))
										})
									]
								}, task.id);
							})
						})] })
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("aside", {
						className: audio_panel_module_css_default.historyCol,
						children: mode === "voice_recommend" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: audio_panel_module_css_default.historyHeader,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", {
								className: audio_panel_module_css_default.historyTitle,
								children: "Recommendation records"
							})
						}), recommendRecords.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: audio_panel_module_css_default.historyEmpty,
							children: "No recommendation records yet — enter a voice requirement on the left and click \"✨ AI recommend voices\"; records appear here automatically"
						}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: audio_panel_module_css_default.historyList,
							children: recommendRecords.map((record) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("details", {
								className: audio_panel_module_css_default.historyItem,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("summary", {
										className: audio_panel_module_css_default.historyCompareSummary,
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: audio_panel_module_css_default.historyPrompt,
												children: record.requirement
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
												className: audio_panel_module_css_default.historyCompareBadge,
												children: [
													record.channel,
													" · ",
													record.recommendations.length,
													" items"
												]
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: audio_panel_module_css_default.historyTime,
												children: formatClock(record.createdAt)
											})
										]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: audio_panel_module_css_default.historyMeta,
										children: [
											"Candidate pool: ",
											record.candidate_count,
											" voices"
										]
									}),
									record.recommendations.map((voice, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: audio_panel_module_css_default.recVoiceRow,
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: audio_panel_module_css_default.recRank,
												children: index + 1
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
												className: audio_panel_module_css_default.recVoiceBody,
												children: [
													/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
														className: audio_panel_module_css_default.recVoiceHead,
														children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", {
															className: audio_panel_module_css_default.recVoiceName,
															title: voice.name,
															children: voice.name
														})
													}),
													voice.reason === "" ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
														className: audio_panel_module_css_default.recReason,
														children: voice.reason
													}),
													/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
														className: audio_panel_module_css_default.historyMeta,
														children: [
															"ID: ",
															voice.voice_id,
															voice.descriptive === void 0 ? "" : ` · ${voice.descriptive}`,
															voice.accent === void 0 ? "" : ` · ${voice.accent}`,
															voice.gender === void 0 ? "" : ` · ${voice.gender}`,
															voice.age === void 0 ? "" : ` · ${voice.age}`
														]
													}),
													voice.description === void 0 || voice.description === "" ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
														className: audio_panel_module_css_default.recDescription,
														children: voice.description.length > 120 ? `${voice.description.slice(0, 119)}…` : voice.description
													})
												]
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
												type: "button",
												className: audio_panel_module_css_default.ghostButton,
												onClick: () => reuseRecommendVoice(voice.voice_id, record.channel_id ?? recommendChannelId),
												children: "Generate with this voice"
											})
										]
									}, `${record.id}:${voice.voice_id}`)),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: audio_panel_module_css_default.historyActions,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: audio_panel_module_css_default.historyIcon,
											title: "Delete this recommendation record",
											onClick: () => void removeRecommendRecord(record.id),
											children: "✕"
										})
									})
								]
							}, record.id))
						})] }) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: audio_panel_module_css_default.historyHeader,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", {
								className: audio_panel_module_css_default.historyTitle,
								children: tt("history.title")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: audio_panel_module_css_default.historyClear,
								onClick: clear,
								children: "Clear"
							})]
						}), entries.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: audio_panel_module_css_default.historyEmpty,
							children: tt("history.empty")
						}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: audio_panel_module_css_default.historyTabs,
							children: [
								"all",
								"tts",
								"music",
								"sfx",
								"voice_design"
							].map((tab) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
								type: "button",
								className: audio_panel_module_css_default.historyTab,
								"data-active": historyTab === tab ? "true" : "false",
								onClick: () => setHistoryTab(tab),
								children: [tab === "all" ? "All" : modeLabelOf(tab), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: audio_panel_module_css_default.historyTabCount,
									children: tab === "all" ? entries.length : historyItems.filter((item) => item.mode === tab).length
								})]
							}, tab))
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: audio_panel_module_css_default.historyList,
							children: (historyTab === "all" ? historyItems : historyItems.filter((item) => item.mode === historyTab)).map((item) => {
								if (item.kind === "compare") return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("details", {
									className: audio_panel_module_css_default.historyItem,
									open: true,
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("summary", {
											className: audio_panel_module_css_default.historyCompareSummary,
											children: [
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: audio_panel_module_css_default.historyPrompt,
													children: item.prompt
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
													className: audio_panel_module_css_default.historyCompareBadge,
													children: [
														"Comparison · ",
														item.models.length,
														" models"
													]
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: audio_panel_module_css_default.historyTime,
													children: formatClock(item.createdAt)
												})
											]
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: audio_panel_module_css_default.historyMeta,
											children: [
												modeLabelOf(item.mode),
												" · ",
												item.models.map((model) => model.model).join(" / ")
											]
										}),
										item.models.map((model) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: audio_panel_module_css_default.historyModelRow,
											children: [
												/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
													className: audio_panel_module_css_default.historyMeta,
													children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: model.model }), model.channel !== void 0 ? ` · ${model.channel}` : ""]
												}),
												model.entry.audio.map((audio, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AudioPlayer, {
													src: audio.url,
													compact: true,
													itemKey: `${item.key}-${model.entry.id}-${index}`
												}, index)),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
													className: audio_panel_module_css_default.historyActions,
													children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
														type: "button",
														className: audio_panel_module_css_default.historyAction,
														onClick: () => openSaveDialog(audioRefsOfEntry(model.entry), contextOfEntry(model.entry)),
														children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(StarIcon, {}), " In library"]
													})
												})
											]
										}, model.entry.id)),
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: audio_panel_module_css_default.historyActions,
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
												type: "button",
												className: audio_panel_module_css_default.historyIcon,
												title: "Restore (backfill config and all models)",
												onClick: () => restoreFromParams(item.models.length > 0 ? paramsOfEntry(item.models[0].entry) : {}, item.mode, item.models[0]?.model ?? "", item.models.map((model) => model.model), overridesOfCompare(item.models), item.models.map((model) => ({
													model: model.model,
													audio: historyAudioToGenerated(model.entry.id, model.entry.audio)
												}))),
												children: "↺"
											}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
												type: "button",
												className: audio_panel_module_css_default.historyIcon,
												title: "Delete the whole comparison task",
												onClick: () => void deleteHistoryEntries(item.models.map((model) => model.entry.id)),
												children: "✕"
											})]
										})
									]
								}, item.key);
								const entry = item.entry;
								return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: audio_panel_module_css_default.historyItem,
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: audio_panel_module_css_default.historyPrompt,
											children: entry.prompt
										}),
										entry.mode === "voice_design" && entry.previewText !== void 0 && entry.previewText.trim() !== "" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: audio_panel_module_css_default.historyMeta,
											title: "Preview text (backfilled into the form when restoring)",
											children: ["Preview text: ", entry.previewText]
										}) : null,
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: audio_panel_module_css_default.historyMeta,
											children: [
												modeLabelOf(entry.mode),
												" · ",
												entry.model,
												entry.channel ? ` · ${entry.channel}` : ""
											]
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: audio_panel_module_css_default.historyTime,
											children: formatClock(entry.createdAt)
										}),
										entry.audio.map((audio, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AudioPlayer, {
											src: audio.url,
											compact: true,
											itemKey: `${entry.id}-${index}`
										}, index)),
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: audio_panel_module_css_default.historyActions,
											children: [
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
													type: "button",
													className: audio_panel_module_css_default.historyIcon,
													title: "Restore (backfill config and prompt)",
													onClick: () => restoreFromParams(paramsOfEntry(entry), entry.mode, entry.model, void 0, void 0, [{
														model: entry.model,
														audio: historyAudioToGenerated(entry.id, entry.audio)
													}]),
													children: "↺"
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
													type: "button",
													className: audio_panel_module_css_default.historyIcon,
													title: "Delete this record",
													onClick: () => void deleteHistoryEntries([entry.id]),
													children: "✕"
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
													type: "button",
													className: audio_panel_module_css_default.historyIcon,
													title: "Add to library",
													onClick: () => openSaveDialog(audioRefsOfEntry(entry), contextOfEntry(entry)),
													children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(StarIcon, {})
												})
											]
										})
									]
								}, item.key);
							})
						})] })] })
					}),
					saveDialog !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(LibrarySaveDialog, {
						api,
						files: saveDialog.files,
						context: saveDialog.context,
						onClose: () => setSaveDialog(null),
						onSaved: onDialogSaved
					}) : null
				]
			});
		}
		//#endregion
		//#region \0dsh-css:/Users/daniilvasin/Desktop/dsh-audiogen-eng-ru/src/client/library.module.css.mjs
		const css$4 = ".JW8tDG_library{flex-direction:column;flex:1;gap:10px;min-width:0;min-height:0;display:flex}.JW8tDG_toolbar{flex-wrap:wrap;flex:none;align-items:center;gap:12px;display:flex}.JW8tDG_searchBox{border:1px solid var(--dsw-alias-border-l2,#d1d5db);background:var(--dsw-alias-bg-layer-1,#fff);min-width:170px;height:33px;color:var(--dsw-alias-label-tertiary,#9ca3af);border-radius:999px;flex:220px;align-items:center;gap:7px;padding:0 11px;display:inline-flex}.JW8tDG_searchBox:focus-within{border-color:var(--dsw-alias-brand-primary,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary,#2563eb) 14%, transparent)}.JW8tDG_searchInput{min-width:0;height:100%;color:var(--dsw-alias-label-primary,#1f2328);background:0 0;border:0;outline:none;flex:1;font-family:inherit;font-size:12.5px}.JW8tDG_searchInput::placeholder{color:var(--dsw-alias-label-tertiary,#9ca3af)}.JW8tDG_typeChips{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-2,#f3f4f6);border-radius:10px;align-items:center;gap:5px;padding:3px;display:inline-flex}.JW8tDG_chip{min-height:27px;color:var(--dsw-alias-label-secondary,#6b7280);white-space:nowrap;cursor:pointer;background:0 0;border:0;border-radius:8px;align-items:center;gap:5px;padding:0 11px;font-family:inherit;font-size:12px;transition:color .12s,background .12s;display:inline-flex}.JW8tDG_chip:hover{color:var(--dsw-alias-label-primary,#1f2328)}.JW8tDG_chip[data-active=true]{color:var(--dsw-alias-brand-primary,#2563eb);background:var(--dsw-alias-bg-layer-1,#fff);font-weight:600;box-shadow:0 1px 3px #0000001a}.JW8tDG_chipCount{background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-tertiary,#9ca3af);font-variant-numeric:tabular-nums;border-radius:999px;padding:1px 6px;font-size:10.5px}.JW8tDG_chip[data-active=true] .JW8tDG_chipCount{background:color-mix(in srgb, var(--dsw-alias-brand-primary,#2563eb) 10%, transparent);color:var(--dsw-alias-brand-primary,#2563eb)}.JW8tDG_filterRow{flex-wrap:wrap;flex:none;align-items:center;gap:6px;display:flex}.JW8tDG_filterLabel{color:var(--dsw-alias-label-tertiary,#9ca3af);font-size:11px;font-weight:600}.JW8tDG_smallChip{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-2,#f3f4f6);min-height:24px;color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer;border-radius:999px;align-items:center;gap:4px;padding:0 10px;font-family:inherit;font-size:11.5px;display:inline-flex}.JW8tDG_smallChip:hover{color:var(--dsw-alias-label-primary,#1f2328);border-color:var(--dsw-alias-label-dimmed,#9ca3af)}.JW8tDG_smallChip[data-active=true]{color:var(--dsw-alias-brand-primary,#2563eb);border-color:var(--dsw-alias-brand-primary,#2563eb);background:color-mix(in srgb, var(--dsw-alias-brand-primary,#2563eb) 9%, transparent);font-weight:600}.JW8tDG_listHead{border-bottom:1px solid var(--dsw-alias-border-l1,#e5e7eb);flex:none;justify-content:space-between;align-items:center;gap:10px;padding-bottom:2px;display:flex}.JW8tDG_listCount{color:var(--dsw-alias-label-tertiary,#9ca3af);font-size:12px}.JW8tDG_listActions{flex-wrap:wrap;align-items:center;gap:6px;display:inline-flex}.JW8tDG_selCount{color:var(--dsw-alias-brand-primary,#2563eb);font-size:11.5px;font-weight:600}.JW8tDG_smallSelect{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-1,#fff);height:27px;color:var(--dsw-alias-label-primary,#1f2328);border-radius:7px;outline:none;padding:0 8px;font-family:inherit;font-size:11.5px}.JW8tDG_ghostBtn{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-1,#fff);min-height:27px;color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer;border-radius:999px;align-items:center;gap:5px;padding:0 11px;font-family:inherit;font-size:11.5px;display:inline-flex}.JW8tDG_ghostBtn:hover:not(:disabled){color:var(--dsw-alias-brand-primary,#2563eb);border-color:var(--dsw-alias-brand-primary,#2563eb)}.JW8tDG_dangerBtn{border:1px solid var(--dsw-alias-label-error,#b91c1c);min-height:27px;color:var(--dsw-alias-label-error,#b91c1c);cursor:pointer;background:0 0;border-radius:999px;align-items:center;gap:5px;padding:0 11px;font-family:inherit;font-size:11.5px;display:inline-flex}.JW8tDG_dangerBtn:hover:not(:disabled){background:color-mix(in srgb, var(--dsw-alias-label-error,#b91c1c) 8%, transparent)}.JW8tDG_ghostBtn:disabled,.JW8tDG_dangerBtn:disabled{opacity:.45;cursor:default}.JW8tDG_stateNote{color:var(--dsw-alias-label-tertiary,#9ca3af);margin:0;padding:8px 4px;font-size:12px}.JW8tDG_stateNote[data-error]{color:var(--dsw-alias-label-error,#b91c1c)}.JW8tDG_empty{text-align:center;color:var(--dsw-alias-label-secondary,#6b7280);flex-direction:column;flex:1;justify-content:center;align-items:center;gap:6px;font-size:13px;display:flex}.JW8tDG_emptyIcon{background:var(--dsw-alias-bg-layer-2,#f3f4f6);border-radius:50%;justify-content:center;align-items:center;width:56px;height:56px;margin-bottom:4px;font-size:26px;display:inline-flex}.JW8tDG_emptyHint{color:var(--dsw-alias-label-tertiary,#9ca3af);margin:0;font-size:11.5px}.JW8tDG_grid{scrollbar-width:thin;scrollbar-color:var(--dsw-alias-border-l2) transparent;flex:1;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));align-content:start;gap:12px;min-height:0;padding:2px 2px 6px;display:grid;overflow-y:auto}.JW8tDG_grid::-webkit-scrollbar{width:8px}.JW8tDG_grid::-webkit-scrollbar-thumb{background:var(--dsw-alias-border-l2);border-radius:999px}.JW8tDG_card{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-1,#fff);cursor:pointer;border-radius:12px;flex-direction:column;gap:7px;padding:11px;transition:border-color .12s,box-shadow .12s,transform .12s;display:flex;position:relative}.JW8tDG_card:hover{border-color:var(--dsw-alias-label-dimmed,#9ca3af);transform:translateY(-1px);box-shadow:0 4px 14px #18203614}.JW8tDG_card[data-selected=true]{border-color:var(--dsw-alias-brand-primary,#2563eb);box-shadow:0 0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary,#2563eb) 24%, transparent)}.JW8tDG_cardCheck{z-index:2;position:absolute;top:9px;right:9px}.JW8tDG_cardCheck input{width:16px;height:16px;accent-color:var(--dsw-alias-brand-primary,#2563eb);cursor:pointer}.JW8tDG_cardHead{justify-content:space-between;align-items:center;gap:8px;display:flex}.JW8tDG_typeBadge{background:var(--dsw-alias-bg-layer-2,#f3f4f6);color:var(--dsw-alias-label-secondary,#6b7280);border-radius:999px;align-items:center;gap:5px;padding:2px 9px;font-size:10.5px;font-weight:600;display:inline-flex}.JW8tDG_typeBadge[data-type=voice]{color:#8b5cf6;background:#8b5cf61f}.JW8tDG_typeBadge[data-type=music]{color:#059669;background:#10b9811f}.JW8tDG_typeBadge[data-type=sfx]{color:#b45309;background:#f59e0b24}.JW8tDG_typeBadge[data-type=tts]{color:#2563eb;background:#3b82f61f}.JW8tDG_cardTime{color:var(--dsw-alias-label-tertiary,#9ca3af);white-space:nowrap;font-size:10.5px}.JW8tDG_cardName{color:var(--dsw-alias-label-primary,#1f2328);-webkit-line-clamp:2;-webkit-box-orient:vertical;min-height:34px;font-size:12.5px;line-height:1.4;display:-webkit-box;overflow:hidden}.JW8tDG_cardFoot{flex-wrap:wrap;align-items:center;gap:5px;display:flex}.JW8tDG_metaChip{background:var(--dsw-alias-bg-layer-2,#f3f4f6);max-width:140px;color:var(--dsw-alias-label-tertiary,#9ca3af);text-overflow:ellipsis;white-space:nowrap;border-radius:999px;padding:1px 8px;font-size:10.5px;overflow:hidden}.JW8tDG_metaChip[data-tag]{color:var(--dsw-alias-brand-primary,#2563eb);background:color-mix(in srgb, var(--dsw-alias-brand-primary,#2563eb) 10%, transparent)}.JW8tDG_drawerMask{z-index:120;backdrop-filter:blur(2px);background:#0000004d;justify-content:flex-end;display:flex;position:absolute;inset:0}.JW8tDG_drawer{background:var(--dsw-alias-bg-layer-1,#fff);border-left:1px solid var(--dsw-alias-border-l2,#d1d5db);flex-direction:column;width:min(430px,100% - 24px);height:100%;animation:.18s ease-out JW8tDG_audiogenDrawerIn;display:flex;box-shadow:-12px 0 36px #0000002e}@keyframes JW8tDG_audiogenDrawerIn{0%{opacity:0;transform:translate(20px)}to{opacity:1;transform:translate(0)}}.JW8tDG_drawerHead{border-bottom:1px solid var(--dsw-alias-border-l1,#e5e7eb);flex:none;justify-content:space-between;align-items:center;gap:10px;padding:13px 14px;display:flex}.JW8tDG_drawerTitle{color:var(--dsw-alias-label-primary,#1f2328);text-overflow:ellipsis;white-space:nowrap;font-size:13.5px;font-weight:700;overflow:hidden}.JW8tDG_iconBtn{width:26px;height:26px;color:var(--dsw-alias-label-tertiary,#9ca3af);cursor:pointer;background:0 0;border:0;border-radius:7px;flex:none;justify-content:center;align-items:center;font-size:16px;line-height:1;display:inline-flex}.JW8tDG_iconBtn:hover{color:var(--dsw-alias-label-primary,#1f2328);background:var(--dsw-alias-bg-layer-2,#f3f4f6)}.JW8tDG_drawerBody{scrollbar-width:thin;scrollbar-color:var(--dsw-alias-border-l2) transparent;flex-direction:column;flex:1;gap:14px;min-height:0;padding:14px;display:flex;overflow-y:auto}.JW8tDG_drawerBody::-webkit-scrollbar{width:8px}.JW8tDG_drawerBody::-webkit-scrollbar-thumb{background:var(--dsw-alias-border-l2);border-radius:999px}.JW8tDG_drawerSection{flex-direction:column;gap:9px;display:flex}.JW8tDG_drawerLabel{letter-spacing:.04em;color:var(--dsw-alias-label-tertiary,#9ca3af);text-transform:uppercase;font-size:11px;font-weight:700}.JW8tDG_drawerPlayerList{flex-direction:column;gap:8px;display:flex}.JW8tDG_drawerPlayer{flex-direction:column;gap:4px;display:flex}.JW8tDG_drawerPlayerName{color:var(--dsw-alias-label-tertiary,#9ca3af);text-overflow:ellipsis;white-space:nowrap;padding-left:4px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;overflow:hidden}.JW8tDG_drawerField{color:var(--dsw-alias-label-secondary,#6b7280);flex-direction:column;gap:4px;font-size:11.5px;font-weight:600;display:flex}.JW8tDG_drawerSplit{grid-template-columns:1fr 1fr;gap:9px;display:grid}.JW8tDG_input,.JW8tDG_textarea{border:1px solid var(--dsw-alias-border-l2,#d1d5db);background:var(--dsw-alias-bg-layer-2,#f7f7f8);width:100%;min-height:32px;color:var(--dsw-alias-label-primary,#1f2328);border-radius:8px;outline:none;padding:6px 9px;font-family:inherit;font-size:12.5px}.JW8tDG_input:focus,.JW8tDG_textarea:focus{border-color:var(--dsw-alias-brand-primary,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary,#2563eb) 12%, transparent)}.JW8tDG_textarea{resize:vertical}.JW8tDG_provenance{border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-layer-2,#f7f7f8);border-radius:10px;flex-direction:column;gap:7px;padding:10px 11px;display:flex}.JW8tDG_provRow{gap:8px;min-width:0;display:flex}.JW8tDG_provKey{width:64px;color:var(--dsw-alias-label-tertiary,#9ca3af);flex:none;padding-top:1px;font-size:11px;font-weight:600}.JW8tDG_provValue{min-width:0;color:var(--dsw-alias-label-primary,#1f2328);overflow-wrap:anywhere;flex-wrap:wrap;align-items:flex-start;gap:6px;font-size:12px;line-height:1.5;display:flex}.JW8tDG_mono{color:var(--dsw-alias-label-secondary,#6b7280);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10.5px}.JW8tDG_promptText{color:var(--dsw-alias-label-secondary,#6b7280)}.JW8tDG_code{background:var(--dsw-alias-bg-layer-3,#eceef1);overflow-wrap:anywhere;border-radius:5px;padding:2px 6px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10.5px}.JW8tDG_paramsDetails summary{cursor:pointer;color:var(--dsw-alias-brand-primary,#2563eb);user-select:none;font-size:11px}.JW8tDG_paramsDetails pre{background:var(--dsw-alias-bg-layer-3,#eceef1);width:100%;max-height:200px;color:var(--dsw-alias-label-secondary,#6b7280);border-radius:7px;margin:5px 0 0;padding:8px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;line-height:1.5;overflow:auto}.JW8tDG_drawerActions{flex-wrap:wrap;align-items:center;gap:8px;display:flex}.JW8tDG_primaryBtn{background:var(--dsw-alias-label-primary,#1f2328);min-height:30px;color:var(--dsw-alias-bg-layer-3,#fff);cursor:pointer;border:0;border-radius:8px;align-items:center;gap:6px;padding:0 13px;font-family:inherit;font-size:12px;font-weight:600;display:inline-flex}.JW8tDG_primaryBtn:disabled{opacity:.5;cursor:default}@media (prefers-reduced-motion:reduce){.JW8tDG_drawer{animation-duration:1ms}}";
		const tagId$4 = "dsh-audiogen/library.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$4) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-audiogen";
			tag.dataset.pluginCss = tagId$4;
			tag.textContent = css$4;
			document.head.appendChild(tag);
		}
		var library_module_css_default = {
			"drawerLabel": "JW8tDG_drawerLabel",
			"toolbar": "JW8tDG_toolbar",
			"listHead": "JW8tDG_listHead",
			"listActions": "JW8tDG_listActions",
			"selCount": "JW8tDG_selCount",
			"dangerBtn": "JW8tDG_dangerBtn",
			"cardHead": "JW8tDG_cardHead",
			"filterLabel": "JW8tDG_filterLabel",
			"cardName": "JW8tDG_cardName",
			"cardCheck": "JW8tDG_cardCheck",
			"iconBtn": "JW8tDG_iconBtn",
			"drawerPlayerList": "JW8tDG_drawerPlayerList",
			"ghostBtn": "JW8tDG_ghostBtn",
			"searchInput": "JW8tDG_searchInput",
			"empty": "JW8tDG_empty",
			"drawer": "JW8tDG_drawer",
			"drawerPlayerName": "JW8tDG_drawerPlayerName",
			"typeChips": "JW8tDG_typeChips",
			"typeBadge": "JW8tDG_typeBadge",
			"cardTime": "JW8tDG_cardTime",
			"drawerSplit": "JW8tDG_drawerSplit",
			"provValue": "JW8tDG_provValue",
			"listCount": "JW8tDG_listCount",
			"filterRow": "JW8tDG_filterRow",
			"drawerTitle": "JW8tDG_drawerTitle",
			"drawerBody": "JW8tDG_drawerBody",
			"input": "JW8tDG_input",
			"provRow": "JW8tDG_provRow",
			"emptyIcon": "JW8tDG_emptyIcon",
			"grid": "JW8tDG_grid",
			"mono": "JW8tDG_mono",
			"chip": "JW8tDG_chip",
			"emptyHint": "JW8tDG_emptyHint",
			"drawerField": "JW8tDG_drawerField",
			"textarea": "JW8tDG_textarea",
			"drawerHead": "JW8tDG_drawerHead",
			"code": "JW8tDG_code",
			"primaryBtn": "JW8tDG_primaryBtn",
			"provenance": "JW8tDG_provenance",
			"metaChip": "JW8tDG_metaChip",
			"card": "JW8tDG_card",
			"library": "JW8tDG_library",
			"drawerSection": "JW8tDG_drawerSection",
			"provKey": "JW8tDG_provKey",
			"promptText": "JW8tDG_promptText",
			"cardFoot": "JW8tDG_cardFoot",
			"drawerMask": "JW8tDG_drawerMask",
			"chipCount": "JW8tDG_chipCount",
			"stateNote": "JW8tDG_stateNote",
			"drawerPlayer": "JW8tDG_drawerPlayer",
			"paramsDetails": "JW8tDG_paramsDetails",
			"searchBox": "JW8tDG_searchBox",
			"smallSelect": "JW8tDG_smallSelect",
			"drawerActions": "JW8tDG_drawerActions",
			"audiogenDrawerIn": "JW8tDG_audiogenDrawerIn",
			"smallChip": "JW8tDG_smallChip"
		};
		//#endregion
		//#region src/client/library-view.tsx
		/**
		* Library view: curated audio assets, organized by type (voice / music / sfx /
		* tts) with categories (voice: male/female/custom; tts: the speaking voice).
		* Search + chips + card grid + detail drawer (full provenance) + batch mode.
		*/
		const TYPE_ORDER = [
			"voice",
			"music",
			"sfx",
			"tts"
		];
		const VOICE_CATEGORIES = [
			"male",
			"female",
			"custom"
		];
		function timeAgo(ts) {
			const diff = Date.now() - ts;
			const minute = 6e4;
			const hour = 60 * minute;
			const day = 24 * hour;
			if (diff < minute) return "just now";
			if (diff < hour) return `${Math.floor(diff / minute)} minutes ago`;
			if (diff < day) return `${Math.floor(diff / hour)} hours ago`;
			if (diff < 7 * day) return `${Math.floor(diff / day)} days ago`;
			const date = new Date(ts);
			return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
		}
		function typeIcon(type) {
			if (type === "voice") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(MicIcon, {});
			if (type === "music") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(MusicNoteIcon, {});
			if (type === "sfx") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(WaveIcon, {});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ListIcon, {});
		}
		function LibraryView(props) {
			const { api, revision } = props;
			const [entries, setEntries] = (0, react.useState)([]);
			const [loading, setLoading] = (0, react.useState)(true);
			const [error, setError] = (0, react.useState)(null);
			const [keyword, setKeyword] = (0, react.useState)("");
			const [typeFilter, setTypeFilter] = (0, react.useState)("all");
			const [categoryFilter, setCategoryFilter] = (0, react.useState)("all");
			const [tagFilter, setTagFilter] = (0, react.useState)(null);
			const [detailId, setDetailId] = (0, react.useState)(null);
			const [batchMode, setBatchMode] = (0, react.useState)(false);
			const [selected, setSelected] = (0, react.useState)(/* @__PURE__ */ new Set());
			const [confirmDelete, setConfirmDelete] = (0, react.useState)(null);
			const [busy, setBusy] = (0, react.useState)(false);
			const [copied, setCopied] = (0, react.useState)(null);
			const load = () => {
				setLoading(true);
				setError(null);
				api.libraryList().then(setEntries).catch((err) => setError(err instanceof Error ? err.message : String(err))).finally(() => setLoading(false));
			};
			(0, react.useEffect)(() => {
				load();
			}, [revision]);
			(0, react.useEffect)(() => {
				setCategoryFilter("all");
			}, [typeFilter]);
			const categoriesOf = (0, react.useMemo)(() => {
				const map = /* @__PURE__ */ new Map();
				for (const entry of entries) {
					if (entry.category === void 0 || entry.category === "") continue;
					const list = map.get(entry.type) ?? [];
					if (!list.includes(entry.category)) list.push(entry.category);
					map.set(entry.type, list);
				}
				return map;
			}, [entries]);
			const tags = (0, react.useMemo)(() => {
				const counts = /* @__PURE__ */ new Map();
				for (const entry of entries) for (const tag of entry.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
				return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14);
			}, [entries]);
			const filtered = (0, react.useMemo)(() => {
				const needle = keyword.trim().toLowerCase();
				return entries.filter((entry) => {
					if (typeFilter !== "all" && entry.type !== typeFilter) return false;
					if (categoryFilter !== "all" && (entry.category ?? "") !== categoryFilter) return false;
					if (tagFilter !== null && !entry.tags.includes(tagFilter)) return false;
					if (needle !== "") {
						if (![
							entry.name,
							...entry.tags,
							entry.provenance.prompt,
							entry.provenance.model ?? "",
							entry.provenance.channel ?? ""
						].join(" ").toLowerCase().includes(needle)) return false;
					}
					return true;
				});
			}, [
				entries,
				keyword,
				typeFilter,
				categoryFilter,
				tagFilter
			]);
			const typeCounts = (0, react.useMemo)(() => {
				const counts = {
					all: entries.length,
					voice: 0,
					music: 0,
					sfx: 0,
					tts: 0
				};
				for (const entry of entries) counts[entry.type] += 1;
				return counts;
			}, [entries]);
			const detail = entries.find((entry) => entry.id === detailId) ?? null;
			/** Voice ID: provenance first; for old records that did not store it, fall back to files[].voiceId. */
			const drawerVoiceId = detail?.provenance.voiceId ?? detail?.files.find((file) => file.voiceId !== void 0)?.voiceId;
			/** Preview text of a voice-design audio: provenance.previewText first; for old records fall back to the params snapshot. */
			const drawerPreviewTextRaw = detail?.provenance.previewText ?? (typeof detail?.provenance.params?.["previewText"] === "string" ? detail.provenance.params["previewText"] : void 0);
			const drawerPreviewText = typeof drawerPreviewTextRaw === "string" && drawerPreviewTextRaw.trim() !== "" ? drawerPreviewTextRaw.trim() : void 0;
			const currentCategoryOptions = (0, react.useMemo)(() => {
				if (typeFilter === "all") return [];
				return [.../* @__PURE__ */ new Set([...categoriesOf.get(typeFilter) ?? [], ...typeFilter === "voice" ? VOICE_CATEGORIES : []])];
			}, [typeFilter, categoriesOf]);
			const toggleSelect = (id) => {
				setSelected((current) => {
					const next = new Set(current);
					if (!next.delete(id)) next.add(id);
					return next;
				});
			};
			const doDelete = async (ids) => {
				setBusy(true);
				try {
					await api.libraryRemove(ids);
					setEntries((current) => current.filter((entry) => !ids.includes(entry.id)));
					setSelected((current) => {
						const next = new Set(current);
						for (const id of ids) next.delete(id);
						return next;
					});
					if (detailId !== null && ids.includes(detailId)) setDetailId(null);
					props.showToast(`Deleted ${ids.length} resource(s)`);
				} catch (err) {
					props.showToast(err instanceof Error ? err.message : "Delete failed");
				} finally {
					setBusy(false);
					setConfirmDelete(null);
				}
			};
			const copyText = async (text, key) => {
				try {
					await navigator.clipboard.writeText(text);
					setCopied(key);
					window.setTimeout(() => setCopied(null), 1400);
				} catch {
					props.showToast("Copy failed");
				}
			};
			const [draft, setDraft] = (0, react.useState)(null);
			(0, react.useEffect)(() => {
				if (detail !== null) setDraft({
					name: detail.name,
					tags: detail.tags.join(", "),
					note: detail.note ?? "",
					type: detail.type,
					category: detail.category ?? ""
				});
			}, [detailId]);
			const saveDraft = async () => {
				if (detail === null || draft === null) return;
				setBusy(true);
				try {
					const result = await api.libraryUpdate({
						id: detail.id,
						name: draft.name,
						tags: draft.tags.split(/[,\uFF0C\u3001\n]/).map((tag) => tag.trim()).filter((tag) => tag !== ""),
						note: draft.note,
						type: draft.type,
						...(draft.type === "voice" || draft.type === "tts") && draft.category.trim() !== "" ? { category: draft.category.trim() } : {}
					});
					if (!result.ok || result.entry === void 0) {
						props.showToast(result.message ?? "Save failed");
						return;
					}
					setEntries((current) => current.map((entry) => entry.id === result.entry.id ? result.entry : entry));
					props.showToast("Resource updated");
				} catch (err) {
					props.showToast(err instanceof Error ? err.message : "Save failed");
				} finally {
					setBusy(false);
				}
			};
			const batchMoveCategory = async (category, type) => {
				if (selected.size === 0) return;
				setBusy(true);
				try {
					for (const id of selected) await api.libraryUpdate({
						id,
						type,
						...category !== "" ? { category } : {}
					});
					await load();
					setSelected(/* @__PURE__ */ new Set());
					props.showToast(`Moved ${selected.size} resource(s)`);
				} catch (err) {
					props.showToast(err instanceof Error ? err.message : "Move failed");
				} finally {
					setBusy(false);
				}
			};
			const [batchTypeSelect, setBatchTypeSelect] = (0, react.useState)("voice");
			const [batchCategorySelect, setBatchCategorySelect] = (0, react.useState)("");
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: library_module_css_default.library,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: library_module_css_default.toolbar,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
							className: library_module_css_default.searchBox,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(SearchIcon, {}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: library_module_css_default.searchInput,
								value: keyword,
								onChange: (event) => setKeyword(event.target.value),
								placeholder: "Search name, tag, prompt, model…"
							})]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: library_module_css_default.typeChips,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
								type: "button",
								className: library_module_css_default.chip,
								"data-active": typeFilter === "all" ? "true" : "false",
								onClick: () => setTypeFilter("all"),
								children: ["All ", /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: library_module_css_default.chipCount,
									children: typeCounts.all
								})]
							}), TYPE_ORDER.map((type) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
								type: "button",
								className: library_module_css_default.chip,
								"data-active": typeFilter === type ? "true" : "false",
								onClick: () => setTypeFilter(type),
								children: [
									typeIcon(type),
									" ",
									LIBRARY_TYPE_LABELS[type],
									" ",
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: library_module_css_default.chipCount,
										children: typeCounts[type]
									})
								]
							}, type))]
						})]
					}),
					typeFilter !== "all" && currentCategoryOptions.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: library_module_css_default.filterRow,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: library_module_css_default.filterLabel,
								children: "Category"
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: library_module_css_default.smallChip,
								"data-active": categoryFilter === "all" ? "true" : "false",
								onClick: () => setCategoryFilter("all"),
								children: "All"
							}),
							currentCategoryOptions.map((category) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: library_module_css_default.smallChip,
								"data-active": categoryFilter === category ? "true" : "false",
								onClick: () => setCategoryFilter(category),
								children: typeFilter === "voice" ? {
									male: "Male",
									female: "Female",
									custom: "Uncategorized"
								}[category] ?? category : category
							}, category))
						]
					}) : null,
					tags.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: library_module_css_default.filterRow,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: library_module_css_default.filterLabel,
							children: "Tags"
						}), tags.map(([tag, count]) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							type: "button",
							className: library_module_css_default.smallChip,
							"data-active": tagFilter === tag ? "true" : "false",
							onClick: () => setTagFilter(tagFilter === tag ? null : tag),
							children: [
								tag,
								" ",
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: library_module_css_default.chipCount,
									children: count
								})
							]
						}, tag))]
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: library_module_css_default.listHead,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: library_module_css_default.listCount,
							children: [filtered.length, " resources"]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: library_module_css_default.listActions,
							children: batchMode ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: library_module_css_default.selCount,
									children: [selected.size, " selected"]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
									className: library_module_css_default.smallSelect,
									value: batchTypeSelect,
									onChange: (event) => {
										setBatchTypeSelect(event.target.value);
										setBatchCategorySelect("");
									},
									children: TYPE_ORDER.map((type) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: type,
										children: LIBRARY_TYPE_LABELS[type]
									}, type))
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									className: library_module_css_default.smallSelect,
									list: "library-category-options",
									placeholder: "Category (optional)",
									value: batchCategorySelect,
									onChange: (event) => setBatchCategorySelect(event.target.value)
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("datalist", {
									id: "library-category-options",
									children: (categoriesOf.get(batchTypeSelect) ?? []).map((category) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", { value: category }, category))
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
									type: "button",
									className: library_module_css_default.ghostBtn,
									disabled: busy || selected.size === 0,
									onClick: () => void batchMoveCategory(batchCategorySelect, batchTypeSelect),
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(CheckIcon, {}), " Move"]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
									type: "button",
									className: library_module_css_default.dangerBtn,
									disabled: busy || selected.size === 0,
									onClick: () => {
										if (confirmDelete === "batch") doDelete([...selected]);
										else setConfirmDelete("batch");
									},
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TrashIcon, {}),
										" ",
										confirmDelete === "batch" ? "Confirm delete" : "Delete selected"
									]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: library_module_css_default.ghostBtn,
									onClick: () => {
										setBatchMode(false);
										setSelected(/* @__PURE__ */ new Set());
										setConfirmDelete(null);
									},
									children: "Exit"
								})
							] }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: library_module_css_default.ghostBtn,
								onClick: () => setBatchMode(true),
								children: "Select multiple"
							})
						})]
					}),
					loading ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: library_module_css_default.stateNote,
						children: "Loading…"
					}) : null,
					error !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: library_module_css_default.stateNote,
						"data-error": true,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: error }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: "If you see not found / 404: the plugin host has not loaded the new code yet — restart `dsh web`, then hard-refresh the browser (Cmd+Shift+R)." })]
					}) : null,
					!loading && error === null && filtered.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: library_module_css_default.empty,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: library_module_css_default.emptyIcon,
								children: "🎧"
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: "The library is still empty" }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: library_module_css_default.emptyHint,
								children: "Click \"Add to library\" on the Studio page to turn audio you like into manageable assets"
							})
						]
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: library_module_css_default.grid,
						children: filtered.map((entry) => {
							const fileCount = entry.files.length;
							const first = entry.files[0];
							return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("article", {
								className: library_module_css_default.card,
								"data-selected": selected.has(entry.id) ? "true" : "false",
								onClick: () => {
									if (batchMode) toggleSelect(entry.id);
									else setDetailId(entry.id);
								},
								role: "button",
								tabIndex: 0,
								onKeyDown: (event) => {
									if (event.key === "Enter" || event.key === " ") {
										event.preventDefault();
										if (batchMode) toggleSelect(entry.id);
										else setDetailId(entry.id);
									}
								},
								children: [
									batchMode ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: library_module_css_default.cardCheck,
										onClick: (event) => event.stopPropagation(),
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: selected.has(entry.id),
											onChange: () => toggleSelect(entry.id)
										})
									}) : null,
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: library_module_css_default.cardHead,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
											className: library_module_css_default.typeBadge,
											"data-type": entry.type,
											children: [typeIcon(entry.type), LIBRARY_TYPE_LABELS[entry.type]]
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: library_module_css_default.cardTime,
											children: timeAgo(entry.createdAt)
										})]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", {
										className: library_module_css_default.cardName,
										title: entry.name,
										children: entry.name
									}),
									first !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										onClick: (event) => event.stopPropagation(),
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AudioPlayer, {
											src: first.url,
											compact: true,
											itemKey: entry.id
										})
									}) : null,
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: library_module_css_default.cardFoot,
										children: [
											entry.category !== void 0 && entry.category !== "" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: library_module_css_default.metaChip,
												children: entry.type === "voice" ? {
													male: "Male",
													female: "Female",
													custom: "Uncategorized"
												}[entry.category] ?? entry.category : entry.category
											}) : null,
											entry.provenance.model !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: library_module_css_default.metaChip,
												title: `Model: ${entry.provenance.model}`,
												children: entry.provenance.model
											}) : null,
											fileCount > 1 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
												className: library_module_css_default.metaChip,
												children: ["×", fileCount]
											}) : null,
											entry.tags.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
												className: library_module_css_default.metaChip,
												"data-tag": true,
												children: [entry.tags[0], entry.tags.length > 1 ? ` +${entry.tags.length - 1}` : ""]
											}) : null
										]
									})
								]
							}, entry.id);
						})
					}),
					detail !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: library_module_css_default.drawerMask,
						onClick: () => setDetailId(null),
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("aside", {
							className: library_module_css_default.drawer,
							onClick: (event) => event.stopPropagation(),
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("header", {
								className: library_module_css_default.drawerHead,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", {
									className: library_module_css_default.drawerTitle,
									children: detail.name
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: library_module_css_default.iconBtn,
									"aria-label": "Close",
									onClick: () => setDetailId(null),
									children: "×"
								})]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: library_module_css_default.drawerBody,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: library_module_css_default.drawerSection,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: library_module_css_default.drawerPlayerList,
											children: detail.files.map((file) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
												className: library_module_css_default.drawerPlayer,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: library_module_css_default.drawerPlayerName,
													children: file.rel.split("/").pop()
												}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AudioPlayer, {
													src: file.url,
													itemKey: `${file.rel}-${detail.createdAt}`
												})]
											}, file.rel))
										})
									}),
									draft !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: library_module_css_default.drawerSection,
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
												className: library_module_css_default.drawerLabel,
												children: "Edit"
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
												className: library_module_css_default.drawerField,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "Name" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
													className: library_module_css_default.input,
													value: draft.name,
													onChange: (event) => setDraft({
														...draft,
														name: event.target.value
													})
												})]
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
												className: library_module_css_default.drawerField,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "Tags (comma-separated)" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
													className: library_module_css_default.input,
													value: draft.tags,
													onChange: (event) => setDraft({
														...draft,
														tags: event.target.value
													})
												})]
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
												className: library_module_css_default.drawerField,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "Notes" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
													className: library_module_css_default.textarea,
													rows: 2,
													value: draft.note,
													onChange: (event) => setDraft({
														...draft,
														note: event.target.value
													})
												})]
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
												className: library_module_css_default.drawerSplit,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
													className: library_module_css_default.drawerField,
													children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "Type" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
														className: library_module_css_default.input,
														value: draft.type,
														onChange: (event) => setDraft({
															...draft,
															type: event.target.value,
															category: ""
														}),
														children: TYPE_ORDER.map((type) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
															value: type,
															children: LIBRARY_TYPE_LABELS[type]
														}, type))
													})]
												}), draft.type === "voice" || draft.type === "tts" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
													className: library_module_css_default.drawerField,
													children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: draft.type === "voice" ? "Category (male/female)" : "Voice key" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
														className: library_module_css_default.input,
														list: "library-category-options",
														value: draft.category,
														onChange: (event) => setDraft({
															...draft,
															category: event.target.value
														}),
														placeholder: draft.type === "voice" ? "male / female / custom" : "voice key"
													})]
												}) : null]
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
												type: "button",
												className: library_module_css_default.primaryBtn,
												disabled: busy,
												onClick: () => void saveDraft(),
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(CheckIcon, {}), " Save changes"]
											})
										]
									}) : null,
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: library_module_css_default.drawerSection,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: library_module_css_default.drawerLabel,
											children: "Provenance (traceable)"
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: library_module_css_default.provenance,
											children: [
												/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
													className: library_module_css_default.provRow,
													children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: library_module_css_default.provKey,
														children: "Type"
													}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
														className: library_module_css_default.provValue,
														children: [
															LIBRARY_TYPE_LABELS[detail.type],
															" · ",
															detail.provenance.mode
														]
													})]
												}),
												detail.provenance.channel !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
													className: library_module_css_default.provRow,
													children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: library_module_css_default.provKey,
														children: "Channel"
													}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: library_module_css_default.provValue,
														children: detail.provenance.channel
													})]
												}) : null,
												detail.provenance.apiUrl !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
													className: library_module_css_default.provRow,
													children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: library_module_css_default.provKey,
														children: "API URL"
													}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: `${library_module_css_default.provValue} ${library_module_css_default.mono}`,
														children: detail.provenance.apiUrl
													})]
												}) : null,
												detail.provenance.model !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
													className: library_module_css_default.provRow,
													children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: library_module_css_default.provKey,
														children: "Model"
													}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
														className: library_module_css_default.provValue,
														children: [detail.provenance.model, detail.provenance.upstream !== void 0 && detail.provenance.upstream !== detail.provenance.model ? ` → ${detail.provenance.upstream}` : ""]
													})]
												}) : null,
												detail.provenance.voice !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
													className: library_module_css_default.provRow,
													children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: library_module_css_default.provKey,
														children: "Voice"
													}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: library_module_css_default.provValue,
														children: detail.provenance.voice
													})]
												}) : null,
												drawerVoiceId !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
													className: library_module_css_default.provRow,
													children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: library_module_css_default.provKey,
														children: "Voice ID"
													}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
														className: library_module_css_default.provValue,
														children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("code", {
															className: library_module_css_default.code,
															children: drawerVoiceId
														}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
															type: "button",
															className: library_module_css_default.iconBtn,
															title: "Copy Voice ID",
															onClick: () => void copyText(drawerVoiceId, `vid-${detail.id}`),
															children: copied === `vid-${detail.id}` ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CheckIcon, {}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CopyIcon, {})
														})]
													})]
												}) : null,
												/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
													className: library_module_css_default.provRow,
													children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: library_module_css_default.provKey,
														children: "Prompt"
													}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: `${library_module_css_default.provValue} ${library_module_css_default.promptText}`,
														children: detail.provenance.prompt || "—"
													})]
												}),
												drawerPreviewText !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
													className: library_module_css_default.provRow,
													children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: library_module_css_default.provKey,
														children: "Preview text"
													}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: `${library_module_css_default.provValue} ${library_module_css_default.promptText}`,
														children: drawerPreviewText
													})]
												}) : null,
												/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
													className: library_module_css_default.provRow,
													children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: library_module_css_default.provKey,
														children: "Created"
													}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: library_module_css_default.provValue,
														children: new Date(detail.createdAt).toLocaleString("en-US", { hour12: false })
													})]
												}),
												detail.provenance.params !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
													className: library_module_css_default.provRow,
													children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: library_module_css_default.provKey,
														children: "Generation parameters"
													}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
														className: library_module_css_default.provValue,
														children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("details", {
															className: library_module_css_default.paramsDetails,
															children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("summary", { children: "View parameter snapshot" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("pre", {
																className: library_module_css_default.code,
																children: JSON.stringify(detail.provenance.params, null, 2)
															})]
														}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
															type: "button",
															className: library_module_css_default.iconBtn,
															title: "Copy parameter JSON",
															onClick: () => void copyText(JSON.stringify(detail.provenance.params, null, 2), `params-${detail.id}`),
															children: copied === `params-${detail.id}` ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CheckIcon, {}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CopyIcon, {})
														})]
													})]
												}) : null,
												/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
													className: library_module_css_default.provRow,
													children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: library_module_css_default.provKey,
														children: "Files"
													}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
														className: `${library_module_css_default.provValue} ${library_module_css_default.mono}`,
														children: [
															detail.files.length,
															" file(s) · ",
															detail.files.map((file) => file.rel).join(", ")
														]
													})]
												})
											]
										})]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: library_module_css_default.drawerActions,
										children: [drawerVoiceId !== void 0 || detail.provenance.voice !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
											type: "button",
											className: library_module_css_default.primaryBtn,
											onClick: () => {
												props.onReuseVoice({
													mode: "tts",
													...drawerVoiceId !== void 0 ? { voiceId: drawerVoiceId } : {},
													...detail.provenance.voice !== void 0 ? { voice: detail.provenance.voice } : {},
													...detail.provenance.model !== void 0 ? { model: detail.provenance.model } : {}
												});
												setDetailId(null);
											},
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(MicIcon, {}), " Use this voice for TTS"]
										}) : null, /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
											type: "button",
											className: library_module_css_default.dangerBtn,
											onClick: () => {
												if (confirmDelete === detail.id) doDelete([detail.id]);
												else setConfirmDelete(detail.id);
											},
											disabled: busy,
											children: [
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TrashIcon, {}),
												" ",
												confirmDelete === detail.id ? "Confirm delete" : "Delete resource"
											]
										})]
									})
								]
							})]
						})
					}) : null
				]
			});
		}
		//#endregion
		//#region \0dsh-css:/Users/daniilvasin/Desktop/dsh-audiogen-eng-ru/src/client/voices.module.css.mjs
		const css$3 = ".zo6laa_view{flex-direction:column;gap:10px;height:100%;min-height:0;padding:14px 16px;display:flex;overflow:hidden}.zo6laa_toolbar{grid-template-columns:repeat(auto-fit,minmax(150px,1fr));align-items:end;gap:8px;display:grid}.zo6laa_field{flex-direction:column;gap:4px;min-width:0;display:flex}.zo6laa_fieldLabel{color:var(--dsw-alias-fg-l3,#6b7280);font-size:12px}.zo6laa_input,.zo6laa_select{border:1px solid var(--dsw-alias-border-l2,#d1d5db);background:var(--dsw-alias-bg,#fff);width:100%;min-height:30px;color:var(--dsw-alias-fg,#111827);border-radius:8px;outline:none;padding:5px 8px;font-size:13px}.zo6laa_input:focus,.zo6laa_select:focus{border-color:var(--dsw-accent,#2563eb)}.zo6laa_primaryBtn{background:var(--dsw-accent,#2563eb);color:#fff;cursor:pointer;border:none;border-radius:8px;align-items:center;gap:6px;height:30px;padding:0 12px;font-size:13px;display:inline-flex}.zo6laa_primaryBtn:hover:not(:disabled){filter:brightness(1.1)}.zo6laa_primaryBtn:disabled{opacity:.6;cursor:not-allowed}.zo6laa_advanced{border:1px solid var(--dsw-alias-border-l2,#e5e7eb);background:var(--dsw-alias-bg-layer-2,#f9fafb);border-radius:8px;padding:6px 10px}.zo6laa_advancedSummary{color:var(--dsw-alias-fg-l3,#6b7280);cursor:pointer;user-select:none;font-size:12px}.zo6laa_advancedGrid{grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-top:8px;display:grid}.zo6laa_checkRow{color:var(--dsw-alias-fg-l2,#374151);align-items:center;gap:6px;min-height:30px;font-size:12px;display:flex}.zo6laa_stateLine{align-items:center;gap:10px;min-height:18px;display:flex}.zo6laa_stateNote{color:var(--dsw-alias-fg-l3,#6b7280);font-size:12px}.zo6laa_stateNote[data-error]{color:#dc2626}.zo6laa_count{color:var(--dsw-alias-fg-l3,#6b7280);font-size:12px}.zo6laa_list{flex-direction:column;flex:1;gap:8px;min-height:0;padding-right:2px;display:flex;overflow-y:auto}.zo6laa_card{border:1px solid var(--dsw-alias-border-l2,#e5e7eb);background:var(--dsw-alias-bg,#fff);border-radius:10px;flex-direction:column;gap:6px;padding:10px 12px;display:flex}.zo6laa_cardHead{flex-wrap:wrap;align-items:center;gap:8px;display:flex}.zo6laa_voiceName{color:var(--dsw-alias-fg,#111827);text-overflow:ellipsis;white-space:nowrap;max-width:60%;font-size:13.5px;font-weight:600;overflow:hidden}.zo6laa_badge{background:var(--dsw-alias-bg-layer-2,#f3f4f6);color:var(--dsw-alias-fg-l3,#6b7280);border-radius:999px;padding:2px 8px;font-size:11px}.zo6laa_badge[data-source=custom],.zo6laa_badge[data-source=owned]{color:#1d4ed8;background:#dbeafe}.zo6laa_meta{color:var(--dsw-alias-fg-l3,#6b7280);flex-wrap:wrap;gap:8px;font-size:11.5px;display:flex}.zo6laa_voiceId{word-break:break-all;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}.zo6laa_description{color:var(--dsw-alias-fg-l2,#374151);max-height:64px;margin:0;font-size:12.5px;line-height:1.5;overflow:hidden}.zo6laa_preview{max-width:340px}.zo6laa_actions{align-items:center;gap:8px;display:flex}.zo6laa_useBtn,.zo6laa_deleteBtn{cursor:pointer;border:1px solid var(--dsw-alias-border-l2,#d1d5db);background:var(--dsw-alias-bg,#fff);height:28px;color:var(--dsw-alias-fg,#111827);border-radius:8px;align-items:center;gap:5px;padding:0 10px;font-size:12.5px;display:inline-flex}.zo6laa_useBtn:hover{border-color:var(--dsw-accent,#2563eb);color:var(--dsw-accent,#2563eb)}.zo6laa_deleteBtn{color:#dc2626}.zo6laa_deleteBtn:hover:not(:disabled){background:#fef2f2;border-color:#dc2626}.zo6laa_deleteBtn:disabled{opacity:.5;cursor:not-allowed}.zo6laa_empty{border:1px dashed var(--dsw-alias-border-l2,#d1d5db);color:var(--dsw-alias-fg-l3,#6b7280);border-radius:10px;justify-content:center;align-items:center;gap:8px;padding:28px 12px;font-size:12.5px;display:flex}.zo6laa_recommend{border:1px solid var(--dsw-alias-border-l2,#e5e7eb);background:var(--dsw-alias-bg-layer-2,#f9fafb);border-radius:10px;flex-direction:column;gap:8px;padding:10px 12px;display:flex}.zo6laa_recommendHead{color:var(--dsw-accent,#2563eb);flex-wrap:wrap;align-items:center;gap:6px;display:flex}.zo6laa_recommendTitle{color:var(--dsw-alias-fg,#111827);font-size:13px;font-weight:600}.zo6laa_recommendHint{color:var(--dsw-alias-fg-l3,#6b7280);font-size:11.5px}.zo6laa_recommendBody{flex-direction:column;gap:8px;display:flex}.zo6laa_recommendInput{border:1px solid var(--dsw-alias-border-l2,#d1d5db);background:var(--dsw-alias-bg,#fff);width:100%;min-height:48px;color:var(--dsw-alias-fg,#111827);resize:vertical;border-radius:8px;outline:none;padding:7px 9px;font-family:inherit;font-size:13px}.zo6laa_recommendInput:focus{border-color:var(--dsw-accent,#2563eb)}.zo6laa_recommendControls{align-items:end;gap:8px;display:flex}.zo6laa_recommendResults{flex-direction:column;gap:8px;margin-top:2px;display:flex}.zo6laa_recommendCard{border-color:var(--dsw-accent,#2563eb);background:color-mix(in srgb, var(--dsw-accent,#2563eb) 4%, var(--dsw-alias-bg,#fff))}.zo6laa_reason{color:var(--dsw-accent,#2563eb);margin:0;font-size:12.5px;line-height:1.5}";
		const tagId$3 = "dsh-audiogen/voices.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$3) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-audiogen";
			tag.dataset.pluginCss = tagId$3;
			tag.textContent = css$3;
			document.head.appendChild(tag);
		}
		var voices_module_css_default = {
			"meta": "zo6laa_meta",
			"checkRow": "zo6laa_checkRow",
			"voiceId": "zo6laa_voiceId",
			"recommendCard": "zo6laa_recommendCard",
			"reason": "zo6laa_reason",
			"count": "zo6laa_count",
			"list": "zo6laa_list",
			"empty": "zo6laa_empty",
			"recommend": "zo6laa_recommend",
			"actions": "zo6laa_actions",
			"advancedSummary": "zo6laa_advancedSummary",
			"recommendHead": "zo6laa_recommendHead",
			"toolbar": "zo6laa_toolbar",
			"description": "zo6laa_description",
			"stateLine": "zo6laa_stateLine",
			"field": "zo6laa_field",
			"badge": "zo6laa_badge",
			"primaryBtn": "zo6laa_primaryBtn",
			"advanced": "zo6laa_advanced",
			"card": "zo6laa_card",
			"useBtn": "zo6laa_useBtn",
			"input": "zo6laa_input",
			"stateNote": "zo6laa_stateNote",
			"recommendBody": "zo6laa_recommendBody",
			"recommendResults": "zo6laa_recommendResults",
			"select": "zo6laa_select",
			"recommendTitle": "zo6laa_recommendTitle",
			"recommendControls": "zo6laa_recommendControls",
			"view": "zo6laa_view",
			"preview": "zo6laa_preview",
			"deleteBtn": "zo6laa_deleteBtn",
			"fieldLabel": "zo6laa_fieldLabel",
			"recommendHint": "zo6laa_recommendHint",
			"cardHead": "zo6laa_cardHead",
			"voiceName": "zo6laa_voiceName",
			"advancedGrid": "zo6laa_advancedGrid",
			"recommendInput": "zo6laa_recommendInput"
		};
		//#endregion
		//#region src/client/voices-view.tsx
		/**
		* Voices view: vendor voice management (browse/filter + delete + reuse).
		*
		* Lists TTS voices of a channel through the host voice-manager:
		* MiniMax (system presets + custom designed/cloned) and ElevenLabs
		* (owned + shared library, with the official /v1/shared-voices server-side
		* filters). Owned/custom voices can be deleted (confirmed); official,
		* shared and system voices are read-only. "Generate with this voice" backfills the
		* studio form and switches to TTS.
		*/
		const SOURCE_LABELS = {
			system: "Official preset",
			custom: "Custom design",
			owned: "Account-owned",
			shared: "Community shared",
			configured: "Channel model"
		};
		/** Language dropdown: ISO 639-1 values; the backend matches both vendor vocabularies (ElevenLabs ISO / MiniMax prefix). */
		const LANGUAGE_OPTIONS = [
			{
				value: "",
				label: "All"
			},
			{
				value: "zh",
				label: "Chinese (Mandarin / Cantonese)"
			},
			{
				value: "en",
				label: "English"
			},
			{
				value: "ja",
				label: "Japanese"
			},
			{
				value: "ko",
				label: "Korean"
			},
			{
				value: "es",
				label: "Spanish"
			},
			{
				value: "fr",
				label: "French"
			},
			{
				value: "de",
				label: "German"
			},
			{
				value: "ru",
				label: "Russian"
			},
			{
				value: "it",
				label: "Italian"
			},
			{
				value: "pt",
				label: "Portuguese"
			},
			{
				value: "ar",
				label: "Arabic"
			},
			{
				value: "hi",
				label: "Hindi"
			}
		];
		function useConfig(scope) {
			const [value, setValue] = (0, react.useState)(scope.getSnapshot().value);
			(0, react.useEffect)(() => scope.subscribe(() => {
				setValue(scope.getSnapshot().value);
			}), [scope]);
			return value;
		}
		function VoicesView(props) {
			const { api, scope, showToast, onReuseVoice } = props;
			const cfg = useConfig(scope);
			const channels = cfg?.channels ?? [];
			const channelOptions = (0, react.useMemo)(() => channels.filter((channel) => channel.apiUrl.trim() !== ""), [channels]);
			const [channelId, setChannelId] = (0, react.useState)("");
			(0, react.useEffect)(() => {
				if (channelId === "" || !channels.some((channel) => channel.id === channelId)) {
					const fallback = channels.find((channel) => channel.id === cfg?.defaultChannelId) ?? channels[0];
					setChannelId(fallback?.id ?? "");
				}
			}, [channels, cfg?.defaultChannelId]);
			const [language, setLanguage] = (0, react.useState)("");
			const [keyword, setKeyword] = (0, react.useState)("");
			const [source, setSource] = (0, react.useState)("");
			const [search, setSearch] = (0, react.useState)("");
			const [useCase, setUseCase] = (0, react.useState)("");
			const [accent, setAccent] = (0, react.useState)("");
			const [gender, setGender] = (0, react.useState)("");
			const [age, setAge] = (0, react.useState)("");
			const [locale, setLocale] = (0, react.useState)("");
			const [category, setCategory] = (0, react.useState)("");
			const [sort, setSort] = (0, react.useState)("");
			const [featured, setFeatured] = (0, react.useState)(false);
			const [freeUsersAllowed, setFreeUsersAllowed] = (0, react.useState)(false);
			const [voices, setVoices] = (0, react.useState)([]);
			const [truncated, setTruncated] = (0, react.useState)(false);
			const [loading, setLoading] = (0, react.useState)(false);
			const [error, setError] = (0, react.useState)(null);
			const [note, setNote] = (0, react.useState)(null);
			const [deletingId, setDeletingId] = (0, react.useState)(null);
			/** Current filter payload (used to query the voice list). */
			const currentFilterPayload = () => ({
				channel: channelId,
				...language.trim() === "" ? {} : { language: language.trim() },
				...keyword.trim() === "" ? {} : { keyword: keyword.trim() },
				...source === "" ? {} : { source },
				...search.trim() === "" ? {} : { search: search.trim() },
				...useCase.trim() === "" ? {} : { use_case: useCase.trim() },
				...accent.trim() === "" ? {} : { accent: accent.trim() },
				...gender.trim() === "" ? {} : { gender: gender.trim() },
				...age.trim() === "" ? {} : { age: age.trim() },
				...locale.trim() === "" ? {} : { locale: locale.trim() },
				...category.trim() === "" ? {} : { category: category.trim() },
				...sort === "" ? {} : { sort },
				...featured ? { featured: true } : {},
				...freeUsersAllowed ? { free_users_allowed: true } : {}
			});
			const load = async () => {
				if (channels.find((item) => item.id === channelId) === void 0) return;
				setLoading(true);
				setError(null);
				setNote(null);
				try {
					const response = await api.voiceList({
						...currentFilterPayload(),
						limit: 500
					});
					if (response.ok) {
						setVoices(response.voices ?? []);
						setTruncated(response.truncated === true);
						setNote(response.note ?? null);
					} else {
						setVoices([]);
						setError(response.message ?? "Failed to fetch the voice list");
					}
				} catch (err) {
					setVoices([]);
					setError(err instanceof Error ? err.message : String(err));
				} finally {
					setLoading(false);
				}
			};
			(0, react.useEffect)(() => {
				if (channelId === "") return;
				load();
			}, [channelId]);
			const remove = async (voice) => {
				if (deletingId !== null) return;
				if (!window.confirm(`Delete voice "${voice.name}" (${voice.voice_id})?\nThis cannot be undone.`)) return;
				setDeletingId(voice.voice_id);
				try {
					const response = await api.voiceDelete({
						channel: channelId,
						voice_id: voice.voice_id,
						confirm: true
					});
					if (response.ok) showToast(`Deleted voice ${voice.name}`);
					else showToast(response.message ?? "Delete failed");
				} catch (err) {
					showToast(err instanceof Error ? err.message : String(err));
				} finally {
					setDeletingId(null);
					load();
				}
			};
			const reuse = (voice) => {
				const ttsModel = channels.find((item) => item.id === channelId)?.models.find((model) => model.category === "tts" || /tts|speech|voice|t2a/i.test(model.alias));
				onReuseVoice({
					mode: "tts",
					voiceId: voice.voice_id,
					...ttsModel === void 0 || ttsModel.alias === "" ? {} : { model: ttsModel.alias }
				});
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: voices_module_css_default.view,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: voices_module_css_default.toolbar,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: voices_module_css_default.field,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: voices_module_css_default.fieldLabel,
									children: "Vendor / Channel"
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
									className: voices_module_css_default.select,
									value: channelId,
									onChange: (event) => setChannelId(event.target.value),
									children: channelOptions.map((channel) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: channel.id,
										children: channel.name
									}, channel.id))
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: voices_module_css_default.field,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: voices_module_css_default.fieldLabel,
									children: "Language"
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
									className: voices_module_css_default.select,
									value: language,
									onChange: (event) => setLanguage(event.target.value),
									children: LANGUAGE_OPTIONS.map((option) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: option.value,
										children: option.label
									}, option.value))
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: voices_module_css_default.field,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: voices_module_css_default.fieldLabel,
									children: "Keyword"
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									className: voices_module_css_default.input,
									value: keyword,
									onChange: (event) => setKeyword(event.target.value),
									placeholder: "Name/description/accent…"
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: voices_module_css_default.field,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: voices_module_css_default.fieldLabel,
									children: "Source"
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
									className: voices_module_css_default.select,
									value: source,
									onChange: (event) => setSource(event.target.value),
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
											value: "",
											children: "All"
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
											value: "system",
											children: "Official preset"
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
											value: "custom",
											children: "Custom design"
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
											value: "owned",
											children: "Account-owned"
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
											value: "shared",
											children: "Community shared"
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
								type: "button",
								className: voices_module_css_default.primaryBtn,
								onClick: () => void load(),
								disabled: loading,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(SearchIcon, {}),
									" ",
									loading ? "Searching…" : "Search voices"
								]
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: voices_module_css_default.stateNote,
						children: "To recommend voices from a requirement description (prompt), use the \"🎤 Voice recommendation\" mode on the left of the Studio page; here you only browse/filter/delete voices."
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("details", {
						className: voices_module_css_default.advanced,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("summary", {
							className: voices_module_css_default.advancedSummary,
							children: "Official shared-library filters (ElevenLabs /v1/shared-voices; ignored by other channels)"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: voices_module_css_default.advancedGrid,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: voices_module_css_default.field,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: voices_module_css_default.fieldLabel,
										children: "Search (search)"
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										className: voices_module_css_default.input,
										value: search,
										onChange: (event) => setSearch(event.target.value)
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: voices_module_css_default.field,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: voices_module_css_default.fieldLabel,
										children: "Use case (use_case)"
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										className: voices_module_css_default.input,
										value: useCase,
										onChange: (event) => setUseCase(event.target.value),
										placeholder: "characters_animation / narration…"
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: voices_module_css_default.field,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: voices_module_css_default.fieldLabel,
										children: "Accent (accent)"
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										className: voices_module_css_default.input,
										value: accent,
										onChange: (event) => setAccent(event.target.value),
										placeholder: "british / american…"
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: voices_module_css_default.field,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: voices_module_css_default.fieldLabel,
										children: "Gender (gender)"
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										className: voices_module_css_default.input,
										value: gender,
										onChange: (event) => setGender(event.target.value),
										placeholder: "male / female"
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: voices_module_css_default.field,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: voices_module_css_default.fieldLabel,
										children: "Age (age)"
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										className: voices_module_css_default.input,
										value: age,
										onChange: (event) => setAge(event.target.value),
										placeholder: "adult / young…"
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: voices_module_css_default.field,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: voices_module_css_default.fieldLabel,
										children: "Locale (locale)"
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										className: voices_module_css_default.input,
										value: locale,
										onChange: (event) => setLocale(event.target.value),
										placeholder: "en-us / en-gb…"
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: voices_module_css_default.field,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: voices_module_css_default.fieldLabel,
										children: "Category (category)"
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										className: voices_module_css_default.input,
										value: category,
										onChange: (event) => setCategory(event.target.value),
										placeholder: "animation…"
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: voices_module_css_default.field,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: voices_module_css_default.fieldLabel,
										children: "Sort (sort)"
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
										className: voices_module_css_default.select,
										value: sort,
										onChange: (event) => setSort(event.target.value),
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: "",
												children: "Default"
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: "most_used",
												children: "most_used"
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: "random",
												children: "random"
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: "oldest",
												children: "oldest"
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: "newest",
												children: "newest"
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: voices_module_css_default.checkRow,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: featured,
										onChange: (event) => setFeatured(event.target.checked)
									}), " Featured only (featured)"]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: voices_module_css_default.checkRow,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: freeUsersAllowed,
										onChange: (event) => setFreeUsersAllowed(event.target.checked)
									}), " Free users only"]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: voices_module_css_default.stateLine,
						children: [
							loading ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: voices_module_css_default.stateNote,
								children: "Fetching the voice list…"
							}) : null,
							!loading && error !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: voices_module_css_default.stateNote,
								"data-error": true,
								children: ["⚠ ", error]
							}) : null,
							!loading && note !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: voices_module_css_default.stateNote,
								children: note
							}) : null,
							!loading && truncated ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: voices_module_css_default.stateNote,
								children: [
									"Truncated: showing the first ",
									voices.length,
									" only; narrow the range with filters"
								]
							}) : null,
							!loading && error === null ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: voices_module_css_default.count,
								children: [voices.length, " voices"]
							}) : null
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: voices_module_css_default.list,
						children: [voices.map((voice) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: voices_module_css_default.card,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: voices_module_css_default.cardHead,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: voices_module_css_default.voiceName,
										title: voice.name,
										children: voice.name
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: voices_module_css_default.badge,
										"data-source": voice.source,
										title: voice.deletable ? "Deletable (custom voice)" : "Read-only (official/shared voices cannot be deleted)",
										children: [SOURCE_LABELS[voice.source], voice.deletable ? "" : " · read-only"]
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: voices_module_css_default.meta,
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
											className: voices_module_css_default.voiceId,
											title: voice.voice_id,
											children: ["ID: ", voice.voice_id]
										}),
										voice.language === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: voice.language }),
										voice.accent === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: voice.accent }),
										voice.gender === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: voice.gender }),
										voice.age === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: voice.age }),
										voice.use_case === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: voice.use_case })
									]
								}),
								voice.description === void 0 || voice.description === "" ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: voices_module_css_default.description,
									children: voice.description
								}),
								voice.preview_url === void 0 || voice.preview_url === "" ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: voices_module_css_default.preview,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AudioPlayer, {
										src: voice.preview_url,
										compact: true
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: voices_module_css_default.actions,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
										type: "button",
										className: voices_module_css_default.useBtn,
										onClick: () => reuse(voice),
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(MicIcon, {}), " Generate with this voice"]
									}), voice.deletable ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
										type: "button",
										className: voices_module_css_default.deleteBtn,
										disabled: deletingId !== null,
										onClick: () => void remove(voice),
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TrashIcon, {}),
											" ",
											deletingId === voice.voice_id ? "Deleting…" : "Delete"
										]
									}) : null]
								})
							]
						}, `${voice.source}:${voice.voice_id}`)), !loading && error === null && voices.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: voices_module_css_default.empty,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(CheckIcon, {}), " No matching voices — adjust the filters, or this channel does not support the voice-library API (some gateways do not map /v1/voices)."]
						}) : null]
					})
				]
			});
		}
		//#endregion
		//#region src/client/AudioGenPanel.tsx
		/**
		* The AI Audio panel shell: header with Studio / Library tabs, toast host, and
		* cross-tab hooks (library refresh after saves, «use this voice» reuse).
		*/
		function AudioGenPanel(props) {
			const { api, scope } = props;
			const [tab, setTab] = (0, react.useState)("studio");
			const [libraryRev, setLibraryRev] = (0, react.useState)(0);
			const [reuse, setReuse] = (0, react.useState)(null);
			const [toast, setToast] = (0, react.useState)(null);
			const toastTimer = (0, react.useRef)(void 0);
			const showToast = (text) => {
				setToast(text);
				if (toastTimer.current !== void 0) window.clearTimeout(toastTimer.current);
				toastTimer.current = window.setTimeout(() => setToast(null), 2400);
			};
			const applyReuseVoice = (payload) => {
				setReuse({
					nonce: Date.now(),
					mode: "tts",
					voiceId: payload.voiceId,
					...payload.model === void 0 ? {} : { model: payload.model }
				});
				setTab("studio");
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: audio_panel_module_css_default.panel,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("header", {
						className: audio_panel_module_css_default.header,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
							className: audio_panel_module_css_default.title,
							children: tt("panel.title")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: audio_panel_module_css_default.tabs,
							role: "tablist",
							"aria-label": "AI Audio",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
									type: "button",
									role: "tab",
									"aria-selected": tab === "studio",
									className: audio_panel_module_css_default.tab,
									"data-active": tab === "studio" ? "true" : "false",
									onClick: () => setTab("studio"),
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GridIcon, {}),
										" ",
										tt("tab.studio")
									]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
									type: "button",
									role: "tab",
									"aria-selected": tab === "library",
									className: audio_panel_module_css_default.tab,
									"data-active": tab === "library" ? "true" : "false",
									onClick: () => setTab("library"),
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ListIcon, {}),
										" ",
										tt("tab.library")
									]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
									type: "button",
									role: "tab",
									"aria-selected": tab === "voices",
									className: audio_panel_module_css_default.tab,
									"data-active": tab === "voices" ? "true" : "false",
									onClick: () => setTab("voices"),
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(MicIcon, {}), " Voice management"]
								})
							]
						})]
					}),
					tab === "studio" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(StudioView, {
						api,
						scope,
						reuse,
						onLibraryChanged: () => setLibraryRev((revision) => revision + 1),
						showToast
					}) : tab === "library" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(LibraryView, {
						api,
						revision: libraryRev,
						showToast,
						onReuseVoice: (payload) => {
							setReuse({
								nonce: Date.now(),
								mode: payload.mode,
								...payload.voice === void 0 ? {} : { voice: payload.voice },
								...payload.voiceId === void 0 ? {} : { voiceId: payload.voiceId },
								...payload.model === void 0 ? {} : { model: payload.model }
							});
							setTab("studio");
						}
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(VoicesView, {
						api,
						scope,
						showToast,
						onReuseVoice: applyReuseVoice
					}),
					toast !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: audio_panel_module_css_default.toast,
						role: "status",
						children: toast
					}) : null
				]
			});
		}
		//#endregion
		//#region \0dsh-css:/Users/daniilvasin/Desktop/dsh-audiogen-eng-ru/src/client/panel.module.css.mjs
		const css$2 = "[data-pane=conversation],[class*=centerCol]{position:relative}[data-dsh-audiogen-view]{z-index:60;background:var(--dsw-alias-bg-base);display:none;position:absolute;inset:0}html[data-dsh-audiogen-active]:not([data-dsh-taskboard-active]):not([data-dsh-ssh-active]) [data-dsh-audiogen-view]{display:block}html[data-dsh-audiogen-active]:not([data-dsh-taskboard-active]):not([data-dsh-ssh-active]) [data-pane=conversation]>:not([data-dsh-audiogen-view]),html[data-dsh-audiogen-active]:not([data-dsh-taskboard-active]):not([data-dsh-ssh-active]) [class*=centerCol]>:not([data-dsh-audiogen-view]){display:none!important}.DkDGfa_entry{width:100%;height:32px;color:var(--dsw-alias-label-secondary);cursor:pointer;white-space:nowrap;background:0 0;border:none;border-radius:8px;align-items:center;gap:8px;padding:0 12px;font-size:13px;display:flex}.DkDGfa_entry:hover{background:var(--dsw-specific-sidebar-nav-item-hover);color:var(--dsw-alias-label-primary)}.DkDGfa_entry[data-active]{background:var(--dsw-specific-sidebar-nav-item-active);color:var(--dsw-alias-label-primary);font-weight:600}.DkDGfa_entryIcon{flex:none;justify-content:center;align-items:center;display:inline-flex}.DkDGfa_entryLabel{text-overflow:ellipsis;overflow:hidden}[data-dsh-frame][data-sidebar-collapsed] .DkDGfa_entry{justify-content:center;width:100%;padding:0}[data-dsh-frame][data-sidebar-collapsed] .DkDGfa_entryLabel{display:none}.DkDGfa_view{overflow:hidden}.DkDGfa_panel,.DkDGfa_panel *,.DkDGfa_panel :before,.DkDGfa_panel :after{box-sizing:border-box}.DkDGfa_panel{background:var(--dsw-alias-bg-base);min-width:0;height:100%;min-height:0;color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family);flex-direction:column;gap:10px;padding:14px 16px 16px;display:flex;position:relative;overflow:hidden}.DkDGfa_panelHeader{flex:none;justify-content:space-between;align-items:center;gap:12px;display:flex}.DkDGfa_panelHeading{align-items:baseline;gap:10px;min-width:0;display:flex}.DkDGfa_panelTitle{color:var(--dsw-alias-label-primary);white-space:nowrap;margin:0;font-size:16px;font-weight:700}.DkDGfa_githubLink{width:22px;height:22px;color:var(--dsw-alias-label-secondary);border-radius:6px;flex:none;justify-content:center;align-items:center;text-decoration:none;transition:color .12s,background .12s;display:inline-flex}.DkDGfa_githubLink:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2)}.DkDGfa_connectionStatus{border:1px solid var(--dsw-alias-label-error);height:28px;color:var(--dsw-alias-label-error);font:inherit;white-space:nowrap;background:0 0;border-radius:8px;flex:none;align-items:center;gap:6px;padding:0 10px;font-size:12px;line-height:1;display:inline-flex}.DkDGfa_connectionStatus[data-connected=true]{border-color:var(--dsw-alias-state-success-primary);color:var(--dsw-alias-state-success-primary)}.DkDGfa_connectionDot{background:currentColor;border-radius:50%;width:6px;height:6px}.DkDGfa_updateBanner{border:1px solid var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary);overflow-wrap:anywhere;border-radius:10px;flex:none;justify-content:space-between;align-items:center;gap:12px;padding:7px 10px 7px 12px;font-size:12px;line-height:1.5;display:flex}.DkDGfa_updateBanner[data-kind=ok]{color:var(--dsw-alias-state-success-primary);border-color:var(--dsw-alias-state-success-primary)}.DkDGfa_updateText{min-width:0}.DkDGfa_updateActions{flex:none;align-items:center;gap:10px;display:inline-flex}.DkDGfa_updateRelease{color:inherit;text-underline-offset:2px;white-space:nowrap;text-decoration:underline}@media (width<=700px){.DkDGfa_panelHeader{align-items:flex-start}.DkDGfa_panelHeading{flex-direction:column;align-items:flex-start;gap:2px}.DkDGfa_updateBanner{flex-direction:column;align-items:flex-start}.DkDGfa_updateActions{justify-content:space-between;width:100%}}.DkDGfa_studio{flex:1;gap:14px;min-width:0;min-height:0;display:flex}.DkDGfa_config{flex-direction:column;flex:none;gap:12px;width:300px;min-width:260px;max-width:340px;height:100%;min-height:0;display:flex;overflow:hidden}.DkDGfa_configScroll{scrollbar-width:thin;scrollbar-color:var(--dsw-alias-border-l2) transparent;flex-direction:column;flex:1;gap:12px;min-height:0;padding-right:2px;display:flex;overflow-y:auto}.DkDGfa_configScroll::-webkit-scrollbar{width:8px}.DkDGfa_configScroll::-webkit-scrollbar-thumb{background:var(--dsw-alias-border-l2);border-radius:999px}.DkDGfa_canvas{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:12px;flex-direction:column;flex:1;min-width:0;min-height:0;display:flex;position:relative;overflow:hidden}.DkDGfa_taskTray{z-index:6;border:1px solid var(--dsw-alias-border-l2);background:color-mix(in srgb, var(--dsw-alias-bg-layer-1) 92%, transparent);backdrop-filter:blur(10px);border-radius:9px;flex-direction:column;width:min(360px,100% - 24px);max-height:calc(100% - 24px);display:flex;position:absolute;top:12px;right:12px;overflow:hidden;box-shadow:0 8px 24px #0000001f}.DkDGfa_taskTray[data-open=false]{width:auto;max-width:calc(100% - 24px)}.DkDGfa_taskTrayHeader{min-height:34px;color:var(--dsw-alias-label-primary);border-bottom:1px solid var(--dsw-alias-border-l1);align-items:stretch;font-size:12px;font-weight:600;display:flex}.DkDGfa_taskTray[data-open=false] .DkDGfa_taskTrayHeader{border-bottom:0}.DkDGfa_taskTrayToggle{min-width:0;color:inherit;cursor:pointer;font:inherit;font-size:inherit;font-weight:inherit;text-align:left;background:0 0;border:0;flex:1;align-items:center;gap:8px;padding:8px 10px;display:flex}.DkDGfa_taskTrayToggle:hover{background:var(--dsw-alias-bg-layer-2)}.DkDGfa_taskTrayCount{min-width:18px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);text-align:center;border-radius:999px;padding:1px 5px;font-size:11px;font-weight:500}.DkDGfa_taskTrayChevron{color:var(--dsw-alias-label-tertiary);margin-left:auto;font-size:12px;font-weight:400}.DkDGfa_taskTrayClose{border:0;border-left:1px solid var(--dsw-alias-border-l1);width:32px;color:var(--dsw-alias-label-tertiary);cursor:pointer;font:inherit;background:0 0;font-size:17px}.DkDGfa_taskTrayClose:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2)}.DkDGfa_taskTray[data-open=false] .DkDGfa_taskTrayToggle{min-height:34px}.DkDGfa_taskRows{min-height:0;overflow-y:auto}.DkDGfa_taskTray[data-open=false] .DkDGfa_taskRows{display:none}.DkDGfa_taskRow{border-top:1px solid var(--dsw-alias-border-l1);grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:7px;padding:7px 10px;display:grid}.DkDGfa_taskRow:first-of-type{border-top:0}.DkDGfa_taskStatus{color:var(--dsw-alias-label-tertiary);white-space:nowrap;font-size:11px}.DkDGfa_taskRow[data-status=running] .DkDGfa_taskStatus{color:var(--dsw-alias-brand-primary)}.DkDGfa_taskRow[data-status=failed] .DkDGfa_taskStatus{color:var(--dsw-alias-label-error)}.DkDGfa_taskPrompt{color:var(--dsw-alias-label-secondary);text-overflow:ellipsis;white-space:nowrap;font-size:11px;overflow:hidden}.DkDGfa_taskRow button{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);cursor:pointer;font:inherit;border:0;border-radius:5px;padding:2px 7px;font-size:11px}.DkDGfa_taskRow button:hover{color:var(--dsw-alias-brand-primary)}.DkDGfa_configGuide{z-index:1100;background:#00000059;place-items:center;padding:20px;display:grid;position:fixed;inset:0}.DkDGfa_configGuideBody{border:1px solid var(--dsw-alias-border-l2);width:min(360px,100%);color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);border-radius:10px;flex-direction:column;gap:12px;padding:18px;display:flex;box-shadow:0 14px 40px #0003}.DkDGfa_configGuideBody span{color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.55}.DkDGfa_configGuideBody button{min-height:30px;color:var(--dsw-alias-bg-layer-1);background:var(--dsw-alias-brand-primary);cursor:pointer;font:inherit;border:0;border-radius:7px;align-self:flex-end;padding:0 12px;font-size:12px}.DkDGfa_history{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:12px;flex-direction:column;flex:none;width:240px;min-width:200px;max-width:280px;min-height:0;display:flex;overflow:hidden}.DkDGfa_historyHeader{border-bottom:1px solid var(--dsw-alias-border-l1);flex:none;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px;display:flex}.DkDGfa_historyFilters{border-bottom:1px solid var(--dsw-alias-border-l1);grid-template-columns:1fr 1fr;gap:6px;padding:8px 10px;display:grid}.DkDGfa_historySearch,.DkDGfa_historyFilters select,.DkDGfa_gallerySearch{box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);min-width:0;min-height:29px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);font:inherit;border-radius:7px;padding:0 8px;font-size:11px}.DkDGfa_historySearch{grid-column:1/-1}.DkDGfa_gallerySearch{width:156px}.DkDGfa_galleryTagInput{box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);width:130px;min-height:29px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);font:inherit;border-radius:7px;padding:0 8px;font-size:11px}.DkDGfa_galleryBulkButton{border:1px solid var(--dsw-alias-border-l2);min-height:29px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);cursor:pointer;font:inherit;border-radius:7px;padding:0 8px;font-size:11px}.DkDGfa_galleryBulkButton:hover:not(:disabled){color:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}.DkDGfa_galleryBulkButton:disabled{opacity:.45;cursor:default}.DkDGfa_historyTitle{color:var(--dsw-alias-label-primary);font-size:13px;font-weight:600}.DkDGfa_historyClear{font:inherit;color:var(--dsw-alias-label-tertiary);border:1px solid var(--dsw-alias-border-l2);cursor:pointer;background:0 0;border-radius:999px;padding:2px 8px;font-size:11.5px}.DkDGfa_historyClear:hover{color:var(--dsw-alias-label-error);border-color:var(--dsw-alias-label-error)}.DkDGfa_historyList{scrollbar-width:thin;scrollbar-color:var(--dsw-alias-border-l2) transparent;flex-direction:column;flex:1;gap:8px;min-height:0;padding:10px;display:flex;overflow-y:auto}.DkDGfa_historyList::-webkit-scrollbar{width:8px}.DkDGfa_historyList::-webkit-scrollbar-thumb{background:var(--dsw-alias-border-l2);border-radius:999px}.DkDGfa_historyEmpty{text-align:center;color:var(--dsw-alias-label-tertiary);flex:1;justify-content:center;align-items:center;padding:20px;font-size:12px;line-height:1.6;display:flex}.DkDGfa_historyItem{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);border-radius:10px;flex-direction:column;flex:none;gap:6px;padding:8px;display:flex}.DkDGfa_historyItem:hover{border-color:var(--dsw-alias-border-l2)}.DkDGfa_historyItem[data-active]{border-color:var(--dsw-alias-brand-primary)}.DkDGfa_historyMain{font:inherit;color:inherit;text-align:left;cursor:pointer;background:0 0;border:none;align-items:flex-start;gap:8px;min-width:0;padding:0;display:flex}.DkDGfa_historyThumb{object-fit:cover;background:var(--dsw-alias-bg-base);border-radius:8px;flex:none;width:52px;height:52px}.DkDGfa_historyThumbPlaceholder{background:var(--dsw-alias-bg-layer-3);border-radius:8px;flex:none;width:52px;height:52px}.DkDGfa_historyInfo{flex-direction:column;flex:1;gap:4px;min-width:0;display:flex}.DkDGfa_historyPrompt{color:var(--dsw-alias-label-primary);-webkit-line-clamp:2;-webkit-box-orient:vertical;font-size:12px;line-height:1.4;display:-webkit-box;overflow:hidden}.DkDGfa_historyMeta{color:var(--dsw-alias-label-tertiary);white-space:nowrap;text-overflow:ellipsis;font-size:11px;overflow:hidden}.DkDGfa_historyActions{justify-content:flex-end;gap:6px;display:flex}.DkDGfa_historyAction{font:inherit;color:var(--dsw-alias-label-secondary);border:1px solid var(--dsw-alias-border-l2);cursor:pointer;background:0 0;border-radius:999px;padding:2px 8px;font-size:11.5px}.DkDGfa_historyAction:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-dimmed)}.DkDGfa_historyAction[data-danger]:hover{color:var(--dsw-alias-label-error);border-color:var(--dsw-alias-label-error)}.DkDGfa_card{background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:12px;flex-direction:column;flex:none;gap:10px;padding:12px;display:flex}.DkDGfa_modeRow{align-items:center;gap:8px;display:flex}.DkDGfa_modePill{flex:1;justify-content:center;height:28px;font-size:13px}.DkDGfa_uploadBox{min-height:128px;color:var(--dsw-alias-label-secondary);border:1.5px dashed var(--dsw-alias-border-l2);cursor:pointer;font:inherit;text-align:center;background:0 0;border-radius:12px;flex-direction:column;justify-content:center;align-items:center;gap:6px;padding:16px;font-size:12.5px;display:flex}.DkDGfa_uploadBox:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-dimmed);background:var(--dsw-alias-interactive-bg-hover)}.DkDGfa_uploadBox:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}.DkDGfa_uploadIcon{color:var(--dsw-alias-label-tertiary);display:inline-flex}.DkDGfa_uploadHint{color:var(--dsw-alias-label-tertiary);font-size:11px}.DkDGfa_reference{flex-direction:column;gap:8px;display:flex}.DkDGfa_referenceImage{object-fit:contain;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:10px;width:100%;max-height:176px}.DkDGfa_referenceActions{gap:8px;display:flex}.DkDGfa_hiddenFile{display:none}.DkDGfa_prompt{width:100%;min-height:120px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-3);border:1px solid var(--dsw-alias-border-l2);resize:vertical;box-sizing:border-box;border-radius:10px;outline:none;padding:10px 12px;font-family:inherit;font-size:13px;line-height:1.6}.DkDGfa_prompt:focus-visible{border-color:var(--dsw-alias-brand-primary)}.DkDGfa_prompt::placeholder{color:var(--dsw-alias-label-tertiary)}.DkDGfa_promptFooter{justify-content:space-between;align-items:center;gap:8px;margin-top:-6px;display:flex}.DkDGfa_templatesButton{border:1px solid var(--dsw-alias-brand-primary);background:linear-gradient(135deg, color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent), color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, transparent));height:26px;color:var(--dsw-alias-brand-primary);cursor:pointer;box-shadow:0 1px 0 color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, transparent);border-radius:999px;align-items:center;gap:6px;padding:0 12px;font-family:inherit;font-size:12px;font-weight:600;transition:transform .12s,box-shadow .12s,background .12s;display:inline-flex}.DkDGfa_templatesButton svg{flex:none}.DkDGfa_templatesButton:hover{background:linear-gradient(135deg, color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, transparent), color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent));color:var(--dsw-alias-brand-primary);box-shadow:0 2px 6px color-mix(in srgb, var(--dsw-alias-brand-primary) 30%, transparent);transform:translateY(-1px)}.DkDGfa_templatesButton:active{transform:translateY(0)}.DkDGfa_enhanceButton{border:1px solid var(--dsw-alias-border-l2);height:26px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);font:inherit;cursor:pointer;border-radius:999px;margin-left:auto;padding:0 11px;font-size:12px}.DkDGfa_enhanceButton:hover:not(:disabled){color:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}.DkDGfa_enhanceButton:disabled{opacity:.5;cursor:default}.DkDGfa_promptCount{color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;font-size:11px}.DkDGfa_paramGroup{flex-direction:column;gap:8px;display:flex}.DkDGfa_paramLabel{color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:600}.DkDGfa_optionRow{flex-wrap:wrap;gap:6px;display:flex}.DkDGfa_optionGrid{grid-template-columns:repeat(3,1fr);gap:6px;display:grid}.DkDGfa_optionPill{justify-content:center}.DkDGfa_paramHint{color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:1.45}.DkDGfa_footer{border-top:1px solid var(--dsw-alias-border-l1);flex-direction:column;flex:none;align-items:stretch;gap:8px;padding:10px 2px 0 0;display:flex}.DkDGfa_modelWrap{flex-direction:column;gap:5px;min-width:0;display:flex}.DkDGfa_modelLabel{color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:600}.DkDGfa_modelSelect{width:100%;height:36px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l2);cursor:pointer;text-align:left;border-radius:18px;outline:none;justify-content:space-between;align-items:center;gap:8px;padding:0 12px;font-family:inherit;font-size:13px;display:flex}.DkDGfa_modelSelect:focus-visible{border-color:var(--dsw-alias-brand-primary)}.DkDGfa_modelSelect:disabled{opacity:.55;cursor:default}.DkDGfa_modelMenu{min-width:0;display:block;position:relative}.DkDGfa_modelMenuList{z-index:40;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l2);border-radius:12px;flex-direction:column;padding:4px;display:flex;position:absolute;bottom:calc(100% + 6px);left:0;right:0;overflow:hidden;box-shadow:0 -8px 24px #0000002e}.DkDGfa_modelMenuItem{width:100%;font:inherit;color:var(--dsw-alias-label-primary);cursor:pointer;text-align:left;white-space:nowrap;text-overflow:ellipsis;background:0 0;border:none;border-radius:8px;padding:7px 10px;font-size:13px;display:block;overflow:hidden}.DkDGfa_modelMenuItem:hover{background:var(--dsw-alias-bg-hover)}.DkDGfa_modelMenuItem[data-selected]{color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-1);font-weight:600}.DkDGfa_generateButton{width:100%}.DkDGfa_generateInner{align-items:center;gap:7px;display:inline-flex}.DkDGfa_canvasState{text-align:center;color:var(--dsw-alias-label-tertiary);flex-direction:column;flex:1;justify-content:center;align-items:center;gap:8px;padding:24px;display:flex}.DkDGfa_canvasStateTitle{color:var(--dsw-alias-label-secondary);font-size:14px;font-weight:600}.DkDGfa_canvasStateHint{max-width:380px;font-size:12px;line-height:1.6}.DkDGfa_canvasEmptyIcon{color:var(--dsw-alias-label-tertiary);margin-bottom:4px;display:inline-flex}.DkDGfa_canvasError{color:var(--dsw-alias-label-error);background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-label-error);overflow-wrap:anywhere;border-radius:10px;flex:none;margin:14px;padding:10px 14px;font-size:12.5px;line-height:1.6}.DkDGfa_canvasBody{scrollbar-width:thin;scrollbar-color:var(--dsw-alias-border-l2) transparent;flex-direction:column;flex:1;gap:10px;min-height:0;padding:14px;display:flex;overflow-y:auto}.DkDGfa_canvasBody::-webkit-scrollbar{width:8px}.DkDGfa_canvasBody::-webkit-scrollbar-thumb{background:var(--dsw-alias-border-l2);border-radius:999px}.DkDGfa_canvasMeta{color:var(--dsw-alias-label-tertiary);flex:none;align-items:center;gap:8px;font-size:12px;display:flex}.DkDGfa_canvasHistoryTag{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l2);white-space:nowrap;border-radius:999px;padding:1px 8px;font-size:11px}.DkDGfa_grid{flex:1;grid-template-rows:repeat(2,minmax(0,1fr));grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;min-height:0;display:grid}.DkDGfa_grid[data-count=\"1\"] .DkDGfa_imageCard{grid-area:1/1/3/3}.DkDGfa_imageCard{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);cursor:zoom-in;border-radius:12px;flex-direction:column;min-height:0;margin:0;display:flex;position:relative;overflow:hidden}.DkDGfa_imageCard:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}.DkDGfa_image{object-fit:cover;background:var(--dsw-alias-bg-base);flex:1;width:100%;min-height:0;display:block}.DkDGfa_imageCaption{color:var(--dsw-alias-label-tertiary);white-space:nowrap;text-overflow:ellipsis;border-top:1px solid var(--dsw-alias-border-l1);padding:7px 10px;font-size:11px;line-height:1.5;overflow:hidden}.DkDGfa_download{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-mask-1);border:1px solid var(--dsw-alias-border-l2);opacity:0;backdrop-filter:blur(4px);border-radius:999px;padding:2px 10px;font-size:12px;font-weight:500;line-height:20px;text-decoration:none;transition:opacity .12s;position:absolute;top:8px;right:8px}.DkDGfa_imageCard:hover .DkDGfa_download{opacity:1}.DkDGfa_download:hover{background:var(--dsw-alias-bg-base)}.DkDGfa_galleryAdd{font:inherit;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-mask-1);border:1px solid var(--dsw-alias-border-l2);cursor:pointer;opacity:0;backdrop-filter:blur(4px);border-radius:999px;align-items:center;gap:5px;padding:2px 10px;font-size:12px;font-weight:500;line-height:20px;transition:opacity .12s;display:inline-flex;position:absolute;top:8px;left:8px}.DkDGfa_imageCard:hover .DkDGfa_galleryAdd{opacity:1}.DkDGfa_galleryAdd:hover{background:var(--dsw-alias-bg-base)}.DkDGfa_galleryAdd:disabled{opacity:.4;cursor:default}.DkDGfa_zoomHint{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-mask-1);border:1px solid var(--dsw-alias-border-l2);opacity:0;backdrop-filter:blur(4px);pointer-events:none;border-radius:999px;align-items:center;gap:5px;padding:2px 10px;font-size:12px;font-weight:500;line-height:20px;transition:opacity .12s;display:inline-flex;position:absolute;bottom:8px;left:8px}.DkDGfa_imageCard:hover .DkDGfa_zoomHint{opacity:1}.DkDGfa_spinner,.DkDGfa_bigSpinner{border:2px solid;border-top-color:#0000;border-radius:50%;flex:none;animation:.8s linear infinite DkDGfa_dshImageGenSpin;display:inline-block}.DkDGfa_spinner{width:11px;height:11px}.DkDGfa_bigSpinner{width:30px;height:30px;color:var(--dsw-alias-state-business-primary);border-width:3px;margin-bottom:6px}.DkDGfa_lightbox{z-index:1000;backdrop-filter:blur(6px);background:#000000b8;justify-content:center;align-items:center;padding:24px;display:flex;position:fixed;inset:0}.DkDGfa_lightboxClose{color:#fff;cursor:pointer;background:#ffffff24;border:1px solid #ffffff47;border-radius:50%;justify-content:center;align-items:center;width:38px;height:38px;display:inline-flex;position:absolute;top:16px;right:16px}.DkDGfa_lightboxClose:hover{background:#ffffff42}.DkDGfa_lightboxNav{color:#fff;cursor:pointer;background:#ffffff24;border:1px solid #ffffff47;border-radius:50%;justify-content:center;align-items:center;width:42px;height:42px;display:inline-flex;position:absolute;top:50%;transform:translateY(-50%)}.DkDGfa_lightboxNav:hover{background:#ffffff42}.DkDGfa_lightboxNav[data-dir=prev]{left:max(20px,50% - 640px)}.DkDGfa_lightboxNav[data-dir=next]{right:max(20px,50% - 640px)}.DkDGfa_lightboxFigure{flex-direction:column;gap:10px;width:min(1100px,100vw - 160px);max-width:min(1100px,100vw - 160px);height:min(820px,100vh - 48px);min-height:0;margin:0;display:flex}.DkDGfa_lightboxStage{background:#ffffff0a;border-radius:10px;flex:1;min-height:0;position:relative;overflow:auto}.DkDGfa_lightboxScaleFrame{justify-content:center;align-items:center;min-width:100%;min-height:100%;display:flex}.DkDGfa_lightboxImage{object-fit:contain;border-radius:10px;max-width:100%;max-height:100%;display:block;box-shadow:0 24px 80px #00000080}.DkDGfa_lightboxTools{justify-content:center;align-items:center;gap:6px;display:flex}.DkDGfa_lightboxTool,.DkDGfa_lightboxZoomLevel,.DkDGfa_lightboxCopy{color:#fff;cursor:pointer;background:#ffffff24;border:1px solid #ffffff47;justify-content:center;align-items:center;display:inline-flex}.DkDGfa_lightboxTool,.DkDGfa_lightboxZoomLevel{height:32px}.DkDGfa_lightboxTool{border-radius:50%;width:32px}.DkDGfa_lightboxZoomLevel{min-width:58px;font:inherit;font-variant-numeric:tabular-nums;border-radius:999px;padding:0 9px;font-size:12px}.DkDGfa_lightboxTool:hover,.DkDGfa_lightboxZoomLevel:hover,.DkDGfa_lightboxCopy:hover{background:#ffffff42}.DkDGfa_lightboxCaptionRow{align-items:flex-start;gap:8px;min-width:0;display:flex}.DkDGfa_lightboxCaption{color:#ffffffe6;-webkit-line-clamp:3;-webkit-box-orient:vertical;flex:1;min-width:0;font-size:12px;line-height:1.6;display:-webkit-box;overflow:hidden}.DkDGfa_lightboxCopy{min-height:28px;font:inherit;white-space:nowrap;border-radius:999px;flex:none;gap:5px;padding:4px 9px;font-size:12px}.DkDGfa_lightboxMeta{justify-content:space-between;align-items:center;gap:12px;display:flex}.DkDGfa_lightboxIndex{color:#fffc;font-variant-numeric:tabular-nums;font-size:12px}.DkDGfa_lightboxActions{align-items:center;gap:8px;display:inline-flex}.DkDGfa_lightboxDownload,.DkDGfa_lightboxEdit{font:inherit;color:#fff;cursor:pointer;background:#ffffff24;border:1px solid #ffffff47;border-radius:999px;padding:4px 14px;font-size:12.5px;font-weight:500;text-decoration:none}.DkDGfa_lightboxDownload:hover,.DkDGfa_lightboxEdit:hover{background:#ffffff42}.DkDGfa_lightboxEdit{color:#fff;background:#ffffff24;border:1px solid #ffffff47;border-radius:999px}@media (width<=720px){.DkDGfa_lightbox{padding:16px}.DkDGfa_lightboxFigure{width:calc(100vw - 32px);max-width:none}.DkDGfa_lightboxNav[data-dir=prev]{left:20px}.DkDGfa_lightboxNav[data-dir=next]{right:20px}.DkDGfa_lightboxCaptionRow,.DkDGfa_lightboxMeta{flex-direction:column;align-items:stretch}.DkDGfa_lightboxCopy,.DkDGfa_lightboxActions{align-self:flex-end}}@keyframes DkDGfa_dshImageGenSpin{to{transform:rotate(360deg)}}.DkDGfa_galleryToast{z-index:30;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-mask-1);border:1px solid var(--dsw-alias-border-l2);backdrop-filter:blur(6px);pointer-events:none;border-radius:999px;align-items:center;gap:7px;padding:6px 16px;font-size:13px;font-weight:500;animation:.16s ease-out DkDGfa_dshImageGenToastIn;display:inline-flex;position:absolute;bottom:24px;left:50%;transform:translate(-50%);box-shadow:0 8px 24px #00000038}@keyframes DkDGfa_dshImageGenToastIn{0%{opacity:0;transform:translate(-50%,6px)}to{opacity:1;transform:translate(-50%)}}@media (prefers-reduced-motion:reduce){.DkDGfa_download,.DkDGfa_spinner,.DkDGfa_bigSpinner{transition:none;animation-duration:1.5s}}.DkDGfa_config[data-gallery=true] .DkDGfa_configScroll>:not(:first-child),.DkDGfa_config[data-gallery=true] .DkDGfa_footer,.DkDGfa_canvas[data-gallery=true]>.DkDGfa_canvasState,.DkDGfa_canvas[data-gallery=true]>.DkDGfa_canvasError,.DkDGfa_canvas[data-gallery=true]>.DkDGfa_canvasBody,.DkDGfa_studio:has(.DkDGfa_config[data-gallery=true])>.DkDGfa_history{display:none}.DkDGfa_config[data-gallery=true] .DkDGfa_configScroll{flex:none;order:1;display:flex;overflow:visible}.DkDGfa_config[data-gallery=true] .DkDGfa_galleryFilters{flex:1;order:2;min-height:0}.DkDGfa_galleryFilters{padding:18px 14px;overflow:hidden auto}.DkDGfa_galleryFilterHeading{color:var(--dsw-alias-label-tertiary);margin:0 4px 10px;font-size:12px;font-weight:600}.DkDGfa_galleryFilter{width:100%;min-height:34px;color:var(--dsw-alias-label-secondary);cursor:pointer;text-align:left;background:0 0;border:0;border-radius:9px;justify-content:space-between;align-items:center;padding:0 10px;display:flex}.DkDGfa_galleryFilter:hover,.DkDGfa_galleryFilter[data-active]{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent)}.DkDGfa_galleryFilterCount{min-width:20px;color:var(--dsw-alias-label-tertiary);background:var(--dsw-alias-bg-layer-2);text-align:center;border-radius:999px;padding:1px 6px;font-size:11px}.DkDGfa_galleryFilterDivider{background:var(--dsw-alias-border-l1);height:1px;margin:18px 4px}.DkDGfa_galleryRatioList{flex-wrap:wrap;gap:6px;display:flex}.DkDGfa_galleryRatio{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);cursor:pointer;border:0;border-radius:999px;padding:6px 10px;font-size:12px}.DkDGfa_galleryRatio[data-active]{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 13%, transparent)}.DkDGfa_galleryTagFilterList{flex-wrap:wrap;gap:6px;display:flex}.DkDGfa_galleryTagFilter{border:1px solid var(--dsw-alias-border-l1);min-width:0;max-width:100%;min-height:27px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);cursor:pointer;font:inherit;border-radius:6px;align-items:center;gap:5px;padding:0 8px;font-size:11px;display:inline-flex}.DkDGfa_galleryTagFilter span:first-child{text-overflow:ellipsis;white-space:nowrap;max-width:112px;overflow:hidden}.DkDGfa_galleryTagFilter span:last-child{color:var(--dsw-alias-label-tertiary);font-size:10px}.DkDGfa_galleryTagFilter:hover,.DkDGfa_galleryTagFilter[data-active]{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent)}.DkDGfa_galleryFilterNote{color:var(--dsw-alias-label-quaternary);margin:20px 4px 0;font-size:11px;line-height:1.5}.DkDGfa_galleryWorkspace{box-sizing:border-box;flex-direction:column;width:100%;min-width:0;height:100%;min-height:0;padding:22px 24px 26px;display:flex;position:absolute;inset:0;overflow:hidden}.DkDGfa_galleryToolbar{flex:none;justify-content:space-between;align-items:center;gap:16px;min-width:0;margin-bottom:18px;display:flex}.DkDGfa_galleryHeading{color:var(--dsw-alias-label-primary);margin:0;font-size:20px;font-weight:700;display:inline}.DkDGfa_galleryCount{color:var(--dsw-alias-label-tertiary);margin-left:8px;font-size:13px}.DkDGfa_galleryToolbarActions{flex-wrap:wrap;align-items:center;gap:10px;min-width:0;display:flex}.DkDGfa_gallerySelectMode,.DkDGfa_galleryBulkButton,.DkDGfa_gallerySelectionClear{border:1px solid var(--dsw-alias-border-l1);min-height:30px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);cursor:pointer;font:inherit;border-radius:7px;padding:0 10px;font-size:12px}.DkDGfa_gallerySelectMode:hover,.DkDGfa_gallerySelectMode[data-active],.DkDGfa_galleryBulkButton:hover:not(:disabled){color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 38%, var(--dsw-alias-border-l1));background:color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent)}.DkDGfa_galleryBulkButton:disabled{cursor:not-allowed;opacity:.45}.DkDGfa_gallerySelectionBar{border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, var(--dsw-alias-border-l1));background:color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, var(--dsw-alias-bg-layer-1));border-radius:9px;flex:none;align-items:center;gap:10px;min-width:0;margin:-4px 0 16px;padding:10px 12px;display:flex}.DkDGfa_gallerySelectionBar strong{color:var(--dsw-alias-brand-primary);flex:none;font-size:12px}.DkDGfa_gallerySelectionClear{margin-left:auto}.DkDGfa_gallerySelectionClear:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2)}.DkDGfa_galleryTagInput,.DkDGfa_gallerySearch{border:1px solid var(--dsw-alias-border-l1);min-width:0;height:30px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);font:inherit;border-radius:7px;outline:none;padding:0 10px;font-size:12px}.DkDGfa_galleryTagInput{flex:190px}.DkDGfa_galleryTagInput:focus,.DkDGfa_gallerySearch:focus{border-color:var(--dsw-alias-brand-primary)}.DkDGfa_galleryViewToggle{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:9px;padding:3px;display:flex}.DkDGfa_galleryViewToggle button,.DkDGfa_gallerySort,.DkDGfa_galleryClear{min-height:30px;color:var(--dsw-alias-label-secondary);cursor:pointer;font:inherit;background:0 0;border:0;border-radius:7px;padding:0 10px;font-size:12px}.DkDGfa_galleryViewToggle button[data-active],.DkDGfa_galleryViewToggle button:hover,.DkDGfa_gallerySort:hover,.DkDGfa_galleryClear:hover{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent)}.DkDGfa_gallerySort{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}.DkDGfa_galleryClear{border:1px solid var(--dsw-alias-border-l1)}.DkDGfa_compareControl{flex-direction:column;gap:6px;margin:0 0 10px;display:flex}.DkDGfa_compareToggle,.DkDGfa_compareModelChoices label{color:var(--dsw-alias-label-secondary);cursor:pointer;align-items:center;gap:6px;font-size:12px;display:flex}.DkDGfa_compareToggle input,.DkDGfa_compareModelChoices input{accent-color:var(--dsw-alias-brand-primary)}.DkDGfa_compareModelChoices{flex-wrap:wrap;gap:6px;display:flex}.DkDGfa_compareModelChoices label{border:1px solid var(--dsw-alias-border-l1);border-radius:5px;padding:4px 6px;font-size:10px}.DkDGfa_comparisonBoard{z-index:4;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);border-radius:8px;flex-direction:column;display:flex;position:absolute;inset:14px;overflow:hidden;box-shadow:0 8px 24px #0000001f}.DkDGfa_comparisonBoard>header{border-bottom:1px solid var(--dsw-alias-border-l1);justify-content:space-between;align-items:center;padding:10px 12px;display:flex}.DkDGfa_comparisonBoard>header div{align-items:baseline;gap:7px;display:flex}.DkDGfa_comparisonBoard>header strong{color:var(--dsw-alias-label-primary);font-size:13px}.DkDGfa_comparisonBoard>header span{color:var(--dsw-alias-label-tertiary);font-size:11px}.DkDGfa_comparisonBoard>header button{border:1px solid var(--dsw-alias-border-l1);min-height:28px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);cursor:pointer;font:inherit;border-radius:5px;padding:0 9px;font-size:11px}.DkDGfa_comparisonGrid{flex:1;grid-template-rows:minmax(0,1fr);grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;min-height:0;padding:12px;display:grid;overflow:auto}.DkDGfa_comparisonGrid article{flex-direction:column;gap:7px;min-width:0;height:100%;min-height:0;display:flex}.DkDGfa_comparisonGrid article>strong{color:var(--dsw-alias-label-primary);font-size:12px}.DkDGfa_comparisonImageButton{cursor:zoom-in;background:var(--dsw-alias-bg-base);border:0;flex:1;width:100%;min-height:0;padding:0;display:flex;overflow:hidden}.DkDGfa_comparisonImageButton:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}.DkDGfa_comparisonGrid article>span{min-height:0;color:var(--dsw-alias-label-tertiary);background:var(--dsw-alias-bg-layer-2);flex:1;place-items:center;font-size:12px;display:grid}.DkDGfa_comparisonGrid img{object-fit:contain;background:var(--dsw-alias-bg-base);flex:1;width:100%;height:100%;min-height:0;max-height:none;display:block}.DkDGfa_comparisonFullscreen{z-index:1200;background:#000000eb;padding:54px 24px 24px;position:fixed;inset:0;overflow:auto}.DkDGfa_comparisonFullscreenGrid{grid-template-columns:repeat(auto-fit,minmax(300px,1fr));align-items:start;gap:18px;min-height:100%;display:grid}.DkDGfa_comparisonFullscreen figure{min-width:0;margin:0}.DkDGfa_comparisonFullscreen figcaption{color:#fff;margin-bottom:8px;font-size:13px;font-weight:600}.DkDGfa_comparisonFullscreen img{background:#111;width:100%;margin-bottom:10px;display:block}.DkDGfa_historyItem[data-comparison]{border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, var(--dsw-alias-border-l1))}.DkDGfa_galleryMasonry{box-sizing:border-box;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--dsw-alias-border-l2) transparent;flex:auto;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:max-content;align-content:start;gap:16px;width:100%;min-width:0;max-width:100%;height:0;min-height:0;padding:2px 8px 16px 2px;display:grid;overflow:hidden scroll}.DkDGfa_galleryMasonry::-webkit-scrollbar{width:8px}.DkDGfa_galleryMasonry::-webkit-scrollbar-thumb{background:var(--dsw-alias-border-l2);border-radius:999px}.DkDGfa_galleryCard{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:14px;width:100%;margin:0;display:block;position:relative;overflow:hidden;box-shadow:0 5px 18px #18203612}.DkDGfa_galleryCard[data-selected]{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary) 26%, transparent), 0 5px 18px #18203612}.DkDGfa_gallerySelect{z-index:2;cursor:pointer;background:#00000094;border:1px solid #ffffffbf;border-radius:7px;place-items:center;width:26px;height:26px;display:grid;position:absolute;top:9px;right:9px}.DkDGfa_gallerySelect input{width:16px;height:16px;accent-color:var(--dsw-alias-brand-primary);cursor:pointer;margin:0}.DkDGfa_galleryImageButton{background:var(--dsw-alias-bg-base);cursor:zoom-in;border:0;width:100%;padding:0;display:block;position:relative}.DkDGfa_galleryImageButton[data-selecting]{cursor:pointer}.DkDGfa_galleryImage{aspect-ratio:4/3;object-fit:cover;width:100%;display:block}.DkDGfa_galleryMasonry[data-view=masonry] .DkDGfa_galleryCard:nth-child(3n+1) .DkDGfa_galleryImage{aspect-ratio:4/5}.DkDGfa_galleryMasonry[data-view=masonry] .DkDGfa_galleryCard:nth-child(3n+2) .DkDGfa_galleryImage{aspect-ratio:4/3}.DkDGfa_galleryMasonry[data-view=masonry] .DkDGfa_galleryCard:nth-child(3n) .DkDGfa_galleryImage{aspect-ratio:3/4}.DkDGfa_galleryBadge{color:#fff;backdrop-filter:blur(4px);background:#121724c2;border-radius:999px;padding:4px 9px;font-size:11px;position:absolute;top:10px;left:10px}.DkDGfa_galleryCardFooter{align-items:center;gap:9px;min-width:0;padding:10px 12px;display:flex}.DkDGfa_galleryAvatar{color:#fff;background:var(--dsw-alias-brand-primary);border-radius:50%;flex:none;place-items:center;width:27px;height:27px;font-size:12px;font-weight:700;display:grid}.DkDGfa_galleryCardInfo{flex-direction:column;flex:1;gap:2px;min-width:0;display:flex}.DkDGfa_galleryCardInfo strong,.DkDGfa_galleryCardInfo small{text-overflow:ellipsis;white-space:nowrap;overflow:hidden}.DkDGfa_galleryCardInfo strong{color:var(--dsw-alias-label-primary);font-size:12px}.DkDGfa_galleryCardInfo small{color:var(--dsw-alias-label-tertiary);font-size:10px}.DkDGfa_galleryTags{flex-wrap:wrap;gap:4px;margin-top:4px;display:flex}.DkDGfa_galleryTags button{max-width:96px;min-height:19px;color:var(--dsw-alias-brand-primary);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent);cursor:pointer;font:inherit;text-overflow:ellipsis;white-space:nowrap;border:0;border-radius:4px;padding:1px 6px;font-size:10px;line-height:1.35;overflow:hidden}.DkDGfa_galleryTags button:hover{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 17%, transparent)}.DkDGfa_galleryTags .DkDGfa_galleryTagEdit{color:var(--dsw-alias-label-tertiary);background:0 0;flex:none}.DkDGfa_galleryTagEditor{align-items:center;gap:6px;padding:0 12px 10px 48px;display:flex}.DkDGfa_galleryTagEditor input{border:1px solid var(--dsw-alias-border-l2);min-width:0;height:27px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);font:inherit;border-radius:6px;outline:none;flex:1;padding:0 8px;font-size:11px}.DkDGfa_galleryTagEditor input:focus{border-color:var(--dsw-alias-brand-primary)}.DkDGfa_galleryTagEditor button{border:1px solid var(--dsw-alias-border-l2);height:27px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);cursor:pointer;font:inherit;border-radius:6px;padding:0 8px;font-size:11px}.DkDGfa_galleryTagEditor button[type=submit]{color:var(--dsw-alias-brand-primary)}.DkDGfa_galleryRemove{width:24px;height:24px;color:var(--dsw-alias-label-tertiary);cursor:pointer;background:0 0;border:0;border-radius:50%;flex:none;padding:0;font-size:18px}.DkDGfa_galleryRemove:hover{color:var(--dsw-alias-state-error);background:var(--dsw-alias-bg-layer-2)}@media (width<=1100px){.DkDGfa_galleryMasonry{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (width<=760px){.DkDGfa_studio{flex-direction:column;overflow:auto}.DkDGfa_config{width:auto;max-width:none;height:auto;min-height:0}.DkDGfa_config[data-gallery=true]{flex:none}.DkDGfa_canvas{min-height:560px}.DkDGfa_galleryToolbar{flex-direction:column;align-items:flex-start}.DkDGfa_galleryToolbarActions{flex-wrap:wrap;width:100%}.DkDGfa_galleryMasonry{grid-template-columns:1fr}}";
		const tagId$2 = "dsh-audiogen/panel.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$2) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-audiogen";
			tag.dataset.pluginCss = tagId$2;
			tag.textContent = css$2;
			document.head.appendChild(tag);
		}
		var panel_module_css_default = {
			"lightboxStage": "DkDGfa_lightboxStage",
			"reference": "DkDGfa_reference",
			"compareModelChoices": "DkDGfa_compareModelChoices",
			"historyActions": "DkDGfa_historyActions",
			"footer": "DkDGfa_footer",
			"lightboxCopy": "DkDGfa_lightboxCopy",
			"configGuide": "DkDGfa_configGuide",
			"historyMain": "DkDGfa_historyMain",
			"historyList": "DkDGfa_historyList",
			"gallerySelect": "DkDGfa_gallerySelect",
			"canvasError": "DkDGfa_canvasError",
			"lightboxImage": "DkDGfa_lightboxImage",
			"dshImageGenToastIn": "DkDGfa_dshImageGenToastIn",
			"historyEmpty": "DkDGfa_historyEmpty",
			"historyInfo": "DkDGfa_historyInfo",
			"modelMenuItem": "DkDGfa_modelMenuItem",
			"galleryImage": "DkDGfa_galleryImage",
			"referenceActions": "DkDGfa_referenceActions",
			"enhanceButton": "DkDGfa_enhanceButton",
			"galleryToast": "DkDGfa_galleryToast",
			"compareToggle": "DkDGfa_compareToggle",
			"templatesButton": "DkDGfa_templatesButton",
			"zoomHint": "DkDGfa_zoomHint",
			"prompt": "DkDGfa_prompt",
			"galleryFilterDivider": "DkDGfa_galleryFilterDivider",
			"modelLabel": "DkDGfa_modelLabel",
			"lightboxScaleFrame": "DkDGfa_lightboxScaleFrame",
			"hiddenFile": "DkDGfa_hiddenFile",
			"lightboxActions": "DkDGfa_lightboxActions",
			"generateButton": "DkDGfa_generateButton",
			"entryIcon": "DkDGfa_entryIcon",
			"optionGrid": "DkDGfa_optionGrid",
			"historyMeta": "DkDGfa_historyMeta",
			"galleryAdd": "DkDGfa_galleryAdd",
			"bigSpinner": "DkDGfa_bigSpinner",
			"lightbox": "DkDGfa_lightbox",
			"lightboxCaptionRow": "DkDGfa_lightboxCaptionRow",
			"galleryTagFilterList": "DkDGfa_galleryTagFilterList",
			"gallerySelectMode": "DkDGfa_gallerySelectMode",
			"historyFilters": "DkDGfa_historyFilters",
			"lightboxZoomLevel": "DkDGfa_lightboxZoomLevel",
			"updateBanner": "DkDGfa_updateBanner",
			"canvasEmptyIcon": "DkDGfa_canvasEmptyIcon",
			"comparisonImageButton": "DkDGfa_comparisonImageButton",
			"paramHint": "DkDGfa_paramHint",
			"connectionStatus": "DkDGfa_connectionStatus",
			"galleryTags": "DkDGfa_galleryTags",
			"panelHeader": "DkDGfa_panelHeader",
			"taskRow": "DkDGfa_taskRow",
			"lightboxCaption": "DkDGfa_lightboxCaption",
			"galleryCount": "DkDGfa_galleryCount",
			"historyItem": "DkDGfa_historyItem",
			"paramGroup": "DkDGfa_paramGroup",
			"panel": "DkDGfa_panel",
			"referenceImage": "DkDGfa_referenceImage",
			"galleryBadge": "DkDGfa_galleryBadge",
			"galleryAvatar": "DkDGfa_galleryAvatar",
			"galleryImageButton": "DkDGfa_galleryImageButton",
			"compareControl": "DkDGfa_compareControl",
			"comparisonFullscreen": "DkDGfa_comparisonFullscreen",
			"uploadIcon": "DkDGfa_uploadIcon",
			"taskTrayCount": "DkDGfa_taskTrayCount",
			"canvasState": "DkDGfa_canvasState",
			"download": "DkDGfa_download",
			"spinner": "DkDGfa_spinner",
			"uploadHint": "DkDGfa_uploadHint",
			"lightboxIndex": "DkDGfa_lightboxIndex",
			"galleryWorkspace": "DkDGfa_galleryWorkspace",
			"galleryMasonry": "DkDGfa_galleryMasonry",
			"galleryTagEditor": "DkDGfa_galleryTagEditor",
			"entryLabel": "DkDGfa_entryLabel",
			"githubLink": "DkDGfa_githubLink",
			"modeRow": "DkDGfa_modeRow",
			"promptFooter": "DkDGfa_promptFooter",
			"configScroll": "DkDGfa_configScroll",
			"paramLabel": "DkDGfa_paramLabel",
			"taskRows": "DkDGfa_taskRows",
			"uploadBox": "DkDGfa_uploadBox",
			"modelSelect": "DkDGfa_modelSelect",
			"canvasMeta": "DkDGfa_canvasMeta",
			"lightboxTools": "DkDGfa_lightboxTools",
			"dshImageGenSpin": "DkDGfa_dshImageGenSpin",
			"galleryFilter": "DkDGfa_galleryFilter",
			"galleryHeading": "DkDGfa_galleryHeading",
			"gallerySort": "DkDGfa_gallerySort",
			"galleryCard": "DkDGfa_galleryCard",
			"generateInner": "DkDGfa_generateInner",
			"galleryFilters": "DkDGfa_galleryFilters",
			"grid": "DkDGfa_grid",
			"image": "DkDGfa_image",
			"galleryViewToggle": "DkDGfa_galleryViewToggle",
			"galleryRemove": "DkDGfa_galleryRemove",
			"modelMenu": "DkDGfa_modelMenu",
			"historyPrompt": "DkDGfa_historyPrompt",
			"gallerySelectionBar": "DkDGfa_gallerySelectionBar",
			"gallerySearch": "DkDGfa_gallerySearch",
			"historyTitle": "DkDGfa_historyTitle",
			"panelHeading": "DkDGfa_panelHeading",
			"galleryBulkButton": "DkDGfa_galleryBulkButton",
			"galleryFilterNote": "DkDGfa_galleryFilterNote",
			"comparisonBoard": "DkDGfa_comparisonBoard",
			"optionPill": "DkDGfa_optionPill",
			"galleryTagInput": "DkDGfa_galleryTagInput",
			"config": "DkDGfa_config",
			"lightboxEdit": "DkDGfa_lightboxEdit",
			"galleryFilterHeading": "DkDGfa_galleryFilterHeading",
			"galleryToolbar": "DkDGfa_galleryToolbar",
			"gallerySelectionClear": "DkDGfa_gallerySelectionClear",
			"galleryClear": "DkDGfa_galleryClear",
			"historyThumb": "DkDGfa_historyThumb",
			"updateText": "DkDGfa_updateText",
			"entry": "DkDGfa_entry",
			"configGuideBody": "DkDGfa_configGuideBody",
			"comparisonGrid": "DkDGfa_comparisonGrid",
			"modelWrap": "DkDGfa_modelWrap",
			"imageCaption": "DkDGfa_imageCaption",
			"studio": "DkDGfa_studio",
			"historyClear": "DkDGfa_historyClear",
			"lightboxFigure": "DkDGfa_lightboxFigure",
			"galleryRatioList": "DkDGfa_galleryRatioList",
			"taskTrayToggle": "DkDGfa_taskTrayToggle",
			"promptCount": "DkDGfa_promptCount",
			"imageCard": "DkDGfa_imageCard",
			"updateActions": "DkDGfa_updateActions",
			"galleryFilterCount": "DkDGfa_galleryFilterCount",
			"panelTitle": "DkDGfa_panelTitle",
			"taskTray": "DkDGfa_taskTray",
			"canvasStateTitle": "DkDGfa_canvasStateTitle",
			"canvasHistoryTag": "DkDGfa_canvasHistoryTag",
			"lightboxDownload": "DkDGfa_lightboxDownload",
			"canvasBody": "DkDGfa_canvasBody",
			"galleryRatio": "DkDGfa_galleryRatio",
			"comparisonFullscreenGrid": "DkDGfa_comparisonFullscreenGrid",
			"lightboxTool": "DkDGfa_lightboxTool",
			"taskTrayHeader": "DkDGfa_taskTrayHeader",
			"canvasStateHint": "DkDGfa_canvasStateHint",
			"history": "DkDGfa_history",
			"modePill": "DkDGfa_modePill",
			"lightboxClose": "DkDGfa_lightboxClose",
			"connectionDot": "DkDGfa_connectionDot",
			"taskTrayChevron": "DkDGfa_taskTrayChevron",
			"taskPrompt": "DkDGfa_taskPrompt",
			"view": "DkDGfa_view",
			"modelMenuList": "DkDGfa_modelMenuList",
			"galleryCardFooter": "DkDGfa_galleryCardFooter",
			"taskTrayClose": "DkDGfa_taskTrayClose",
			"optionRow": "DkDGfa_optionRow",
			"historyHeader": "DkDGfa_historyHeader",
			"lightboxNav": "DkDGfa_lightboxNav",
			"historyThumbPlaceholder": "DkDGfa_historyThumbPlaceholder",
			"canvas": "DkDGfa_canvas",
			"galleryCardInfo": "DkDGfa_galleryCardInfo",
			"historyAction": "DkDGfa_historyAction",
			"card": "DkDGfa_card",
			"updateRelease": "DkDGfa_updateRelease",
			"historySearch": "DkDGfa_historySearch",
			"galleryTagFilter": "DkDGfa_galleryTagFilter",
			"galleryToolbarActions": "DkDGfa_galleryToolbarActions",
			"galleryTagEdit": "DkDGfa_galleryTagEdit",
			"taskStatus": "DkDGfa_taskStatus",
			"lightboxMeta": "DkDGfa_lightboxMeta"
		};
		//#endregion
		//#region src/client/mount.tsx
		/**
		* Panel view mounting for the AI Audio panel.
		*
		* Like dsh-imagegen, the panel takes over the center column at the DOM level:
		* a container is appended inside the conversation grid item and a data
		* attribute on <html> hides/shows it.
		*/
		const PANEL_VIEW_SELECTOR = "[data-dsh-audiogen-view]";
		const CONVERSATION_COLUMN_SELECTOR = "[data-pane=\"conversation\"], [class*=\"centerCol\"]";
		const ACTIVE_ATTR = "data-dsh-audiogen-active";
		const OTHER_ACTIVE_ATTRS = [
			"data-dsh-taskboard-active",
			"data-dsh-ssh-active",
			"data-dsh-imagegen-active"
		];
		const ACTIVATE_EVENT = "dsh-panel-activate";
		const PANEL_NAME = "audiogen";
		function conversationColumn() {
			return document.querySelector(CONVERSATION_COLUMN_SELECTOR) ?? void 0;
		}
		function mountPanel(controller, api, scope) {
			let root;
			let container;
			const ensure = () => {
				if (container !== void 0) {
					if (container.isConnected) return;
					root?.unmount();
					root = void 0;
					container.remove();
					container = void 0;
				}
				for (const stale of document.querySelectorAll(PANEL_VIEW_SELECTOR)) if (stale instanceof HTMLElement && stale !== container) stale.remove();
				const column = conversationColumn();
				if (column === void 0) return;
				container = document.createElement("div");
				container.dataset.dshAudiogenView = "";
				container.className = panel_module_css_default.view;
				column.appendChild(container);
				root = (0, react_dom_client.createRoot)(container);
				root.render(/* @__PURE__ */ (0, react_jsx_runtime.jsx)(AudioGenPanel, {
					api,
					scope
				}));
			};
			const waitObserver = new MutationObserver(() => {
				ensure();
			});
			waitObserver.observe(document.body, {
				childList: true,
				subtree: true
			});
			const applyActive = () => {
				if (controller.getSnapshot().panelOpen) {
					for (const attr of OTHER_ACTIVE_ATTRS) document.documentElement.removeAttribute(attr);
					document.documentElement.setAttribute(ACTIVE_ATTR, "");
					document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: PANEL_NAME }));
				} else document.documentElement.removeAttribute(ACTIVE_ATTR);
			};
			const onOtherActivate = (event) => {
				const detail = event.detail;
				if ((detail === "ssh" || detail === "taskboard" || detail === "imagegen") && controller.getSnapshot().panelOpen) controller.close();
			};
			const SIDEBAR_ROW_SELECTOR = "[class*=\"sessionRow\"], [class*=\"projectRow\"], [class*=\"searchResultRow\"], [class*=\"searchResultWorkspace\"], [class*=\"newSession\"]";
			const onClickSidebarRow = (event) => {
				if (!controller.getSnapshot().panelOpen) return;
				const target = event.target;
				if (target === null) return;
				if (target.closest(SIDEBAR_ROW_SELECTOR) !== null) controller.close();
			};
			document.addEventListener("click", onClickSidebarRow, true);
			document.addEventListener(ACTIVATE_EVENT, onOtherActivate);
			const unsubscribe = controller.subscribe(applyActive);
			applyActive();
			ensure();
			return () => {
				document.removeEventListener("click", onClickSidebarRow, true);
				document.removeEventListener(ACTIVATE_EVENT, onOtherActivate);
				waitObserver.disconnect();
				unsubscribe();
				document.documentElement.removeAttribute(ACTIVE_ATTR);
				root?.unmount();
				root = void 0;
				container?.remove();
				container = void 0;
			};
		}
		//#endregion
		//#region src/client/sidebar-entry.ts
		const ENTRY_SELECTOR = "[data-dsh-audiogen-entry]";
		const FAMILY_ENTRY_SELECTOR = "[data-dsh-taskboard-entry], [data-dsh-ssh-entry], [data-dsh-imagegen-entry], [data-dsh-audiogen-entry]";
		function sidebarRoot() {
			const column = document.querySelector("[data-pane=\"sidebar\"], [class*=\"sidebarCol\"]");
			if (column === null) return void 0;
			return column.querySelector("[class*=\"logoRow\"]")?.parentElement ?? column.firstElementChild;
		}
		function newSessionButton(root) {
			const nested = root.querySelector("button[class*=\"newSession\"]");
			if (nested !== null) return nested;
			for (const child of root.children) if (child.tagName === "BUTTON") return child;
		}
		function createEntry(controller, label, tooltip) {
			const entry = document.createElement("button");
			entry.type = "button";
			entry.dataset.dshAudiogenEntry = "";
			entry.className = panel_module_css_default.entry;
			entry.setAttribute("aria-label", label);
			entry.setAttribute("title", tooltip);
			entry.innerHTML = "<span class=\"" + panel_module_css_default.entryIcon + "\"><svg viewBox=\"0 0 16 16\" width=\"14\" height=\"14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3 3.5h10v9H3z\"/><path d=\"M1.5 5.5v5\"/><path d=\"M14.5 5.5v5\"/><path d=\"M6 6.5l4 1.5-4 1.5z\"/></svg></span><span class=\"" + panel_module_css_default.entryLabel + "\">" + label + "</span>";
			entry.addEventListener("click", () => {
				controller.toggle();
			});
			return entry;
		}
		function placeEntry(root, entry) {
			const button = newSessionButton(root);
			if (button === void 0) return false;
			if (entry.parentElement !== root) {
				const row = button.closest("[class*=\"logoRow\"]");
				const base = row !== null && row.parentElement === root ? row : button;
				const family = Array.from(root.children).filter((el) => el instanceof HTMLElement && el.matches(FAMILY_ENTRY_SELECTOR));
				const anchor = family.length > 0 ? family[family.length - 1].nextElementSibling : base.nextElementSibling;
				root.insertBefore(entry, anchor);
			}
			return true;
		}
		function mountSidebarEntry(controller, label, tooltip) {
			for (const stale of document.querySelectorAll(ENTRY_SELECTOR)) if (stale instanceof HTMLElement) stale.remove();
			const entry = createEntry(controller, label, tooltip);
			let root;
			let placed = false;
			const tryPlace = () => {
				if (root !== void 0 && !root.isConnected) {
					rootObserver.disconnect();
					root = void 0;
					placed = false;
				}
				if (placed) {
					if (document.body.contains(entry)) return;
					rootObserver.disconnect();
					root = void 0;
					placed = false;
				}
				root ??= sidebarRoot();
				if (root === void 0) return;
				placed = placeEntry(root, entry);
				if (placed) rootObserver.observe(root, {
					childList: true,
					subtree: true
				});
			};
			const waitObserver = new MutationObserver(() => {
				tryPlace();
			});
			waitObserver.observe(document.body, {
				childList: true,
				subtree: true
			});
			const rootObserver = new MutationObserver(() => {
				if (root === void 0 || !root.isConnected) {
					placed = false;
					tryPlace();
					return;
				}
				if (!root.contains(entry)) placed = placeEntry(root, entry);
			});
			const syncActive = () => {
				if (controller.getSnapshot().panelOpen) entry.dataset.active = "true";
				else delete entry.dataset.active;
			};
			const unsubscribe = controller.subscribe(syncActive);
			syncActive();
			tryPlace();
			return () => {
				waitObserver.disconnect();
				rootObserver.disconnect();
				unsubscribe();
				entry.remove();
			};
		}
		//#endregion
		//#region src/client/settings-form.ts
		/**
		* Staged form model behind the plugin settings card. A card stages what the
		* user types and writes it only when they save — the settings write is a
		* durable, revision-fenced document mutation, so staging keeps what is on
		* screen exactly what a save would store. Self-contained slice of the same
		* pattern the dsh-web-ui family cards use (this package must not depend on a
		* sibling UI package).
		*/
		/** A free-text field. An empty draft clears the field. */
		function textField(field) {
			return {
				field,
				format: (value) => typeof value === "string" ? value : "",
				parse: (text) => {
					const trimmed = text.trim();
					return trimmed === "" ? { kind: "clear" } : {
						kind: "set",
						value: trimmed
					};
				}
			};
		}
		/** A boolean field, edited through true/false draft text. */
		function booleanField(field) {
			return {
				field,
				format: (value) => typeof value === "boolean" ? String(value) : "",
				parse: (text) => {
					if (text === "true") return {
						kind: "set",
						value: true
					};
					if (text === "false") return {
						kind: "set",
						value: false
					};
				}
			};
		}
		/**
		* Stages one card's edits over one settings scope and writes them on save.
		*
		* The Host is the only authority on whether a value was accepted — its
		* validators own the constraints no schema can express — so the outcome is
		* read back from the section rather than predicted here. A save that did not
		* land keeps its drafts, so the user can correct them instead of retyping.
		*/
		var CardForm = class {
			scope;
			options;
			specs;
			staged = /* @__PURE__ */ new Map();
			listeners = /* @__PURE__ */ new Set();
			saving = false;
			failed = false;
			/**
			* @param scope - the bound settings scope for this card's namespace.
			* @param specs - the fields this card edits.
			* @param options.secretSettled - for secret fields, whether the namespace
			*   currently holds a stored secret (the redacted view never round-trips the
			*   value, so a write's outcome is read from the secrets sidecar instead).
			*/
			constructor(scope, specs, options = {}) {
				this.scope = scope;
				this.options = options;
				this.specs = new Map(specs.map((spec) => [spec.field, spec]));
				scope.subscribe(() => {
					this.publish();
				});
			}
			/** Publish a projection of this form, rebuilt whenever the scope or a draft changes. */
			bind(project) {
				const store = (0, _deepseek_ai_dsh_client_store.createSnapshotStore)(project());
				this.listeners.add(() => {
					store.set(project());
				});
				return store;
			}
			/** Read the card-level state: what the Host serves, and what a save would do. */
			shell() {
				const snapshot = this.scope.getSnapshot();
				const plan = this.plan();
				return {
					available: snapshot.status !== "loading",
					exposed: snapshot.status === "ready",
					writable: snapshot.writable,
					dirty: plan.length > 0,
					invalid: plan.some((item) => item.run === void 0),
					saving: this.saving,
					failed: this.failed
				};
			}
			/** Read one field's state from the effective section and its staged draft. */
			field(field) {
				const spec = this.specOf(field);
				const staged = this.staged.get(field);
				if (staged === void 0) return {
					text: spec.format(this.sectionValue(field)),
					overridden: this.stored(field),
					invalid: false
				};
				const write = staged.clear ? { kind: "clear" } : spec.parse(staged.text);
				return {
					text: staged.text,
					overridden: write?.kind === "set",
					invalid: write === void 0 && !(spec.secret === true && staged.text.trim() === "")
				};
			}
			/** The actions the card's slot registration injects. */
			actions() {
				return {
					edit: (field, text) => {
						this.stage(field, {
							text,
							clear: false
						});
					},
					resetField: (field) => {
						this.stage(field, {
							text: this.specOf(field).format(this.baseValue(field)),
							clear: true
						});
					},
					save: () => {
						this.save();
					},
					discard: () => {
						if (this.staged.size === 0 && !this.failed) return;
						this.staged.clear();
						this.failed = false;
						this.publish();
					}
				};
			}
			/**
			* Write every staged edit, then re-seed from what the Host accepted.
			* @returns settlement after every write and the read-back.
			*/
			async save() {
				const plan = this.plan();
				const writes = plan.flatMap((item) => item.run === void 0 ? [] : [item.run]);
				if (plan.length === 0 || this.saving || writes.length !== plan.length) return;
				this.saving = true;
				this.failed = false;
				this.publish();
				let landed = true;
				for (const write of writes) landed = await write() && landed;
				if (landed) this.staged.clear();
				this.saving = false;
				this.failed = !landed;
				this.publish();
			}
			/**
			* Every staged edit a save would write. An entry whose draft is not a value
			* its field accepts carries no write: the form is still dirty, and the save
			* refuses rather than dropping the edit. A staged edit that matches the
			* effective section is not a write at all.
			*/
			plan() {
				const plan = [];
				for (const [field, staged] of this.staged) {
					const spec = this.specOf(field);
					if (staged.clear) {
						if (spec.secret === true ? this.options.secretSettled?.(field) ?? false : this.stored(field)) plan.push({
							field,
							run: () => this.clear(field)
						});
						continue;
					}
					if (staged.text === spec.format(this.sectionValue(field))) continue;
					const write = spec.parse(staged.text);
					if (write === void 0) plan.push({
						field,
						run: void 0
					});
					else if (write.kind === "clear") plan.push({
						field,
						run: () => this.clear(field)
					});
					else plan.push({
						field,
						run: () => this.store(field, write.value)
					});
				}
				return plan;
			}
			async clear(field) {
				await this.scope.unset(field);
				if (this.specOf(field).secret === true) return !(this.options.secretSettled?.(field) ?? false);
				return !this.stored(field);
			}
			async store(field, value) {
				await this.scope.set(field, value);
				if (this.specOf(field).secret === true) return this.options.secretSettled?.(field) ?? true;
				return this.userLayer()?.[field] === value;
			}
			stage(field, edit) {
				this.staged.set(field, edit);
				this.failed = false;
				this.publish();
			}
			specOf(field) {
				const spec = this.specs.get(field);
				if (spec === void 0) throw new Error(`settings card has no field ${field}`);
				return spec;
			}
			snapshotOf() {
				return this.scope.getSnapshot();
			}
			sectionValue(field) {
				return this.snapshotOf().value?.[field];
			}
			baseValue(field) {
				return this.snapshotOf().base?.[field];
			}
			userLayer() {
				return this.snapshotOf().user;
			}
			stored(field) {
				const user = this.userLayer();
				return user !== void 0 && Object.hasOwn(user, field);
			}
			publish() {
				for (const listener of [...this.listeners]) listener();
			}
		};
		//#endregion
		//#region src/client/channels-form.ts
		/**
		* Staged form model for the channel list of the settings card. Mirrors the
		* CardForm staging pattern (dirty → one save) but for a structured value, so
		* the card can edit N channels, per-channel keys, and the default-channel
		* flag, then persist everything in one revision-fenced mutate call.
		*
		* Storage rules (dictated by dsh-settings semantics):
		*  - the whole `channels` array is written wholesale via `path: ['channels']`;
		*  - every channel's API key lives at `channelSecrets.<channelId>` (a secret
		*    dict), written per-key so untouched keys are never clobbered by a save
		*    the reader could not see (keys are redacted out of the wire view);
		*  - path ops never navigate *inside* the channels array.
		*/
		/** Deep equality over JSON-compatible data (the change predicate). */
		function deepEqualJson(a, b) {
			if (a === b) return true;
			if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
			if (Array.isArray(a) || Array.isArray(b)) {
				if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
				return a.every((entry, index) => deepEqualJson(entry, b[index]));
			}
			const left = a;
			const right = b;
			const keys = Object.keys(left);
			if (keys.length !== Object.keys(right).length) return false;
			return keys.every((key) => key in right && deepEqualJson(left[key], right[key]));
		}
		/** Trim and normalize a draft channel (models never carry empty aliases). */
		function stripChannel(channel) {
			const models = channel.models.map((model) => ({
				alias: model.alias.trim(),
				id: model.id.trim() === "" ? model.alias.trim() : model.id.trim(),
				...model.category === void 0 ? {} : { category: model.category }
			})).filter((model) => model.alias !== "");
			return {
				id: channel.id,
				preset: channel.preset,
				name: channel.name.trim(),
				apiUrl: channel.apiUrl.trim(),
				models: [...new Map(models.map((model) => [model.alias, model])).values()]
			};
		}
		var ChannelsForm = class {
			scope;
			stagedChannels = null;
			stagedKeys = /* @__PURE__ */ new Map();
			stagedDefault = null;
			listeners = /* @__PURE__ */ new Set();
			saving = false;
			failed = false;
			constructor(scope) {
				this.scope = scope;
				scope.subscribe(() => {
					this.publish();
				});
				scope.subscribeSecretSets(() => {
					this.publish();
				});
			}
			/** Publish a projection of this form, rebuilt on every scope or draft change. */
			bind(project) {
				const store = (0, _deepseek_ai_dsh_client_store.createSnapshotStore)(project());
				this.listeners.add(() => {
					store.set(project());
				});
				return store;
			}
			/** Subscribe to staged and persisted channel changes. */
			subscribe(listener) {
				this.listeners.add(listener);
				return () => {
					this.listeners.delete(listener);
				};
			}
			/** The staged channel list, or the scope value when nothing is staged. */
			channelsValue() {
				const view = this.scope.getSnapshot().value;
				return this.stagedChannels ?? (Array.isArray(view?.channels) ? view.channels.map(toDraft) : []);
			}
			/** Whether a channel currently holds a stored or staged secret. */
			keyHeld(id) {
				const edit = this.stagedKeys.get(id);
				if (edit !== void 0) return edit.kind === "set" && edit.value !== "";
				return this.scope.getSecretSetSnapshot(`channelSecrets.${id}`);
			}
			defaultValue() {
				if (this.stagedDefault !== null) return this.stagedDefault;
				const view = this.scope.getSnapshot().value;
				const channels = this.channelsValue();
				if (view?.defaultChannelId !== void 0 && channels.some((channel) => channel.id === view.defaultChannelId)) return view.defaultChannelId;
				return channels[0]?.id ?? "";
			}
			dirtyValue() {
				const channels = this.channelsValue();
				const stagedChanged = this.stagedChannels !== null && !deepEqualJson(this.stagedChannels, scopeChannelsOf(this.scope));
				const scopeDefault = this.scope.getSnapshot().value?.defaultChannelId ?? channels[0]?.id ?? "";
				const defaultChanged = this.stagedDefault !== null && this.stagedDefault !== scopeDefault;
				return stagedChanged || defaultChanged || this.stagedKeys.size > 0;
			}
			/** The card-facing snapshot. */
			snapshot() {
				const channels = this.channelsValue();
				const keySet = {};
				for (const channel of channels) keySet[channel.id] = this.keyHeld(channel.id);
				return {
					channels,
					keySet,
					defaultChannelId: this.defaultValue(),
					dirty: this.dirtyValue(),
					writable: this.scope.getSnapshot().writable !== false,
					saving: this.saving,
					failed: this.failed
				};
			}
			/** The actions the card's slot registration injects. */
			actions() {
				return {
					setChannels: (channels) => {
						this.stageChannels(channels);
					},
					setChannelKey: (id, value) => {
						this.stageKey(id, value);
					},
					setDefaultChannel: (id) => {
						this.stagedDefault = id;
						this.failed = false;
						this.publish();
					},
					commit: () => this.commit(),
					discard: () => {
						if (this.stagedChannels === null && this.stagedKeys.size === 0 && this.stagedDefault === null && !this.failed) return;
						this.stagedChannels = null;
						this.stagedKeys.clear();
						this.stagedDefault = null;
						this.failed = false;
						this.publish();
					}
				};
			}
			stageChannels(channels) {
				const cleaned = channels.map(stripChannel);
				this.stagedChannels = cleaned;
				this.failed = false;
				this.publish();
			}
			stageKey(id, value) {
				if (value === void 0 || value.trim() === "") {
					if (this.keyHeld(id)) this.stagedKeys.set(id, { kind: "clear" });
				} else this.stagedKeys.set(id, {
					kind: "set",
					value: value.trim()
				});
				this.failed = false;
				this.publish();
			}
			/** Build the single batch of path ops a save performs. */
			planOps() {
				const ops = [];
				if (this.stagedChannels !== null) {
					ops.push({
						op: "set",
						path: ["channels"],
						value: this.stagedChannels
					});
					ops.push({
						op: "unset",
						path: ["apiUrl"]
					});
					ops.push({
						op: "unset",
						path: ["apiKey"]
					});
					ops.push({
						op: "unset",
						path: ["imageModels"]
					});
				}
				for (const [id, edit] of this.stagedKeys) if (edit.kind === "set") ops.push({
					op: "set",
					path: ["channelSecrets", id],
					value: edit.value
				});
				else ops.push({
					op: "unset",
					path: ["channelSecrets", id]
				});
				if (this.stagedDefault !== null) ops.push({
					op: "set",
					path: ["defaultChannelId"],
					value: this.stagedDefault
				});
				return ops;
			}
			/**
			* Write every staged edit, then re-seed from what the Host accepted.
			* @returns settlement after the write settles.
			*/
			async commit() {
				if (this.saving) return;
				const ops = this.planOps();
				if (ops.length === 0) return;
				this.saving = true;
				this.failed = false;
				this.publish();
				try {
					await this.scope.mutateOps(ops);
					this.stagedChannels = null;
					this.stagedKeys.clear();
					this.stagedDefault = null;
					this.failed = false;
				} catch {
					this.failed = true;
				} finally {
					this.saving = false;
					this.publish();
				}
			}
			publish() {
				for (const listener of [...this.listeners]) listener();
			}
		};
		/** Project a stored channel into a draft (secrets never travel in channels). */
		function toDraft(channel) {
			return {
				id: channel.id,
				preset: channel.preset,
				name: channel.name,
				apiUrl: channel.apiUrl,
				models: channel.models.map((model) => ({ ...model }))
			};
		}
		/** The scope's current channels value (a plain array), for change detection. */
		function scopeChannelsOf(scope) {
			const view = scope.getSnapshot().value;
			return Array.isArray(view?.channels) ? view.channels : [];
		}
		//#endregion
		//#region \0dsh-css:/Users/daniilvasin/Desktop/dsh-audiogen-eng-ru/src/client/settings-card.module.css.mjs
		const css$1 = ".zM8KKG_card{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);border-radius:12px;list-style:none;transition:border-color .16s,background .16s}.zM8KKG_card:hover{border-color:var(--dsw-alias-label-dimmed)}.zM8KKG_card:has(.zM8KKG_body){background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-label-dimmed)}.zM8KKG_header{appearance:none;width:100%;font:inherit;color:inherit;text-align:left;cursor:pointer;background:0 0;border:0;border-radius:12px;align-items:center;gap:12px;padding:14px 16px;display:flex}.zM8KKG_header:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}.zM8KKG_headText{flex-direction:column;flex:1;gap:4px;min-width:0;display:flex}.zM8KKG_name{color:var(--dsw-alias-label-primary);font-size:15px;font-weight:600;line-height:1.4}.zM8KKG_description{color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:1.5}.zM8KKG_chevron,.zM8KKG_chevronOpen{color:var(--dsw-alias-label-tertiary);flex:none;transition:transform .16s}.zM8KKG_chevronOpen{transform:rotate(180deg)}.zM8KKG_pending{white-space:nowrap;background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary);border-radius:999px;flex:none;padding:1px 8px;font-size:11px;font-weight:500;line-height:17px}.zM8KKG_body{border-top:1px solid var(--dsw-alias-border-l2);margin:0 16px;padding-bottom:8px}.zM8KKG_field{flex-direction:column;gap:6px;padding:12px 0;display:flex}.zM8KKG_field+.zM8KKG_field{border-top:1px solid var(--dsw-alias-border-l2)}.zM8KKG_head{align-items:center;gap:8px;display:flex}.zM8KKG_label{min-width:0;color:var(--dsw-alias-label-primary);flex:1;font-size:13px;font-weight:500;line-height:1.5}.zM8KKG_reset{font:inherit;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:none;padding:0;font-size:12px;line-height:1.5}.zM8KKG_reset:hover:not(:disabled){color:var(--dsw-alias-label-primary)}.zM8KKG_reset:disabled{cursor:default;opacity:.5}.zM8KKG_input,.zM8KKG_select{box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);height:34px;font:inherit;color:var(--dsw-alias-label-primary);border-radius:8px;outline:none;padding:0 12px;font-size:13px;line-height:1.5}.zM8KKG_input:focus-visible,.zM8KKG_select:focus-visible{border-color:var(--dsw-alias-brand-primary)}.zM8KKG_input:disabled,.zM8KKG_select:disabled{color:var(--dsw-alias-label-tertiary);cursor:default}.zM8KKG_sectionTitle{color:var(--dsw-alias-label-primary);margin:0;font-size:14px;line-height:1.4}.zM8KKG_sectionHint{color:var(--dsw-alias-label-tertiary);margin:-4px 0 2px;font-size:12px;line-height:1.5}.zM8KKG_sectionHeader{justify-content:space-between;align-items:flex-start;gap:12px;display:flex}.zM8KKG_sectionHeader .zM8KKG_sectionHint{max-width:430px}.zM8KKG_readOnly{color:var(--dsw-alias-label-tertiary);margin:12px 0 0;font-size:12px;line-height:1.5}.zM8KKG_link{color:var(--dsw-alias-brand-primary);text-decoration:none}.zM8KKG_link:hover{text-decoration:underline}.zM8KKG_channelSection{padding:6px 0 2px}.zM8KKG_channelEmpty{color:var(--dsw-alias-label-tertiary);margin:10px 0 0;font-size:12px;line-height:1.5}.zM8KKG_channelList{flex-direction:column;gap:6px;margin:10px 0 0;padding:0;list-style:none;display:flex}.zM8KKG_channelRow{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);border-radius:10px;align-items:center;gap:10px;padding:8px 10px;display:flex}.zM8KKG_channelRow[data-action]{flex-wrap:wrap}.zM8KKG_channelDotReady,.zM8KKG_channelDotWarn{border-radius:50%;flex:none;width:9px;height:9px}.zM8KKG_channelDotReady{background:var(--dsw-color-success,#2fbf71)}.zM8KKG_channelDotWarn{background:var(--dsw-color-danger,#e5484d)}.zM8KKG_channelMain{appearance:none;min-width:0;font:inherit;text-align:left;cursor:pointer;background:0 0;border:0;flex-direction:column;flex:1;gap:3px;padding:0;display:flex}.zM8KKG_channelName{color:var(--dsw-alias-label-primary);text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:600;line-height:1.4;overflow:hidden}.zM8KKG_channelMeta{flex-wrap:wrap;align-items:center;gap:4px 8px;display:flex}.zM8KKG_channelHost{color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:1.5;font-family:var(--dsw-font-family-mono,monospace);text-overflow:ellipsis;white-space:nowrap;max-width:180px;overflow:hidden}.zM8KKG_channelBadge{white-space:nowrap;background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary);border-radius:999px;padding:0 7px;font-size:11px;font-weight:500;line-height:17px}.zM8KKG_channelBadge[data-warn]{color:var(--dsw-alias-label-error)}.zM8KKG_channelAction{appearance:none;font:inherit;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:0;border-radius:6px;flex:none;padding:4px 8px;font-size:12px;line-height:1.5}.zM8KKG_channelAction:hover:not(:disabled){color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-module-platform)}.zM8KKG_channelAction[data-danger]{color:var(--dsw-alias-label-error)}.zM8KKG_channelAction:disabled{opacity:.45;cursor:default}.zM8KKG_channelDanger{appearance:none;border:1px solid var(--dsw-alias-label-error);color:var(--dsw-alias-label-error);font:inherit;cursor:pointer;background:0 0;border-radius:6px;flex:none;padding:3px 10px;font-size:12px}.zM8KKG_channelDanger:hover:not(:disabled){background:color-mix(in srgb, var(--dsw-alias-label-error) 12%, transparent)}.zM8KKG_channelDanger:disabled{opacity:.45;cursor:default}.zM8KKG_deleteConfirmText{min-width:0;color:var(--dsw-alias-label-error);flex:1;font-size:12px;line-height:1.5}.zM8KKG_channelAddRow{flex-wrap:wrap;gap:10px;margin-top:10px;display:flex}.zM8KKG_channelAdd{appearance:none;border:1px dashed var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));min-width:180px;min-height:44px;color:var(--dsw-alias-label-secondary);font:inherit;cursor:pointer;background:0 0;border-radius:12px;flex:1 1 0;padding:0 12px;font-size:12px}.zM8KKG_channelAdd:hover:not(:disabled){color:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}.zM8KKG_channelAdd:disabled{opacity:.45;cursor:default}.zM8KKG_editorWrap{margin-top:10px}.zM8KKG_channelEditor{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-module-platform);border-radius:12px;flex-direction:column;gap:2px;padding:14px 16px;display:flex}.zM8KKG_editorHeader{align-items:baseline;gap:8px;padding-bottom:4px;display:flex}.zM8KKG_editorTitle{color:var(--dsw-alias-label-primary);font-size:14px;font-weight:600;line-height:22px}.zM8KKG_editorTag{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}.zM8KKG_customSettings{border-top:1px solid var(--dsw-alias-border-l2);margin-top:6px;padding-top:10px}.zM8KKG_customSettingsSummary{cursor:pointer;width:fit-content;color:var(--dsw-alias-label-secondary);border-radius:6px;align-items:center;gap:6px;margin-left:-4px;padding:2px 4px;font-size:12px;font-weight:500;line-height:18px;list-style:none;display:flex}.zM8KKG_customSettingsSummary::-webkit-details-marker{display:none}.zM8KKG_customSettingsSummary:before{content:\"\";border-bottom:1.5px solid;border-right:1.5px solid;width:5px;height:5px;transition:transform .12s;transform:rotate(-45deg)translate(-1px,-1px)}.zM8KKG_customSettings[open]>.zM8KKG_customSettingsSummary:before{transform:rotate(45deg)translate(-1px,-1px)}.zM8KKG_customSettingsSummary:hover{color:var(--dsw-alias-label-primary)}.zM8KKG_customSettingsSummary:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}.zM8KKG_customSettingsBody{flex-direction:column;gap:6px;padding-top:10px;display:flex}.zM8KKG_modelCatalog{border-top:1px solid var(--dsw-alias-border-l2);flex-direction:column;gap:10px;margin-top:6px;padding-top:12px;display:flex}.zM8KKG_modelCatalogHead{justify-content:space-between;align-items:flex-start;gap:12px;display:flex}.zM8KKG_modelCatalogTitle{color:var(--dsw-alias-label-primary);font-size:13px;font-weight:500;line-height:1.5;display:block}.zM8KKG_modelCatalogMeta{color:var(--dsw-alias-label-tertiary);margin-top:1px;font-size:12px;line-height:1.5;display:block}.zM8KKG_linkButton{box-sizing:border-box;height:28px;color:var(--dsw-alias-label-tertiary);font:inherit;cursor:pointer;background:0 0;border:none;border-radius:14px;align-items:center;padding:0 10px;font-size:12px;line-height:18px;display:inline-flex}.zM8KKG_linkButton:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-module-platform));color:var(--dsw-alias-label-secondary)}.zM8KKG_linkButton:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}.zM8KKG_linkButton:disabled{opacity:.5;cursor:default}.zM8KKG_modelEmpty{border:1px dashed var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));text-align:center;color:var(--dsw-alias-label-tertiary);border-radius:8px;margin:0;padding:12px;font-size:12px;line-height:18px}.zM8KKG_modelRows{flex-direction:column;gap:8px;margin:0;padding:0;list-style:none;display:flex}.zM8KKG_modelRow{grid-template-columns:minmax(0,1fr) auto minmax(0,1.2fr) auto auto;align-items:center;gap:6px;display:grid}.zM8KKG_modelInput{min-width:0;height:32px}.zM8KKG_modelArrow{color:var(--dsw-alias-label-tertiary);font-size:12px}.zM8KKG_modelCategorySelect{cursor:pointer;min-width:0;max-width:108px;height:32px;padding:0 6px}.zM8KKG_modelRowRemove{appearance:none;width:24px;height:24px;color:var(--dsw-alias-label-tertiary);font:inherit;cursor:pointer;background:0 0;border:0;border-radius:6px;flex:none;padding:0;font-size:14px;line-height:24px}.zM8KKG_modelRowRemove:hover:not(:disabled){color:var(--dsw-alias-label-error);background:var(--dsw-alias-bg-module-platform)}.zM8KKG_modelRowRemove:disabled{opacity:.45;cursor:default}.zM8KKG_modelCatalogTools{align-items:center;gap:8px;display:flex}.zM8KKG_addModel{appearance:none;border:1px solid var(--dsw-alias-border-l2);min-height:30px;color:var(--dsw-alias-label-secondary);font:inherit;cursor:pointer;background:0 0;border-radius:8px;padding:0 12px;font-size:12px}.zM8KKG_addModel:hover:not(:disabled){color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-dimmed)}.zM8KKG_addModel:disabled{opacity:.45;cursor:default}.zM8KKG_modelBadge{white-space:nowrap;background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-tertiary);border-radius:999px;flex:none;padding:0 7px;font-size:11px;line-height:17px}.zM8KKG_detectOk{color:var(--dsw-color-success,var(--dsw-alias-label-secondary));margin:0;font-size:12px;line-height:1.5}.zM8KKG_candidatePanel{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);border-radius:10px;flex-direction:column;gap:8px;padding:10px 12px;display:flex}.zM8KKG_candidateHead{justify-content:space-between;align-items:center;gap:12px;display:flex}.zM8KKG_candidateTitle{color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:500;line-height:18px}.zM8KKG_candidateList{flex-direction:column;gap:4px;max-height:220px;margin:0;padding:0;list-style:none;display:flex;overflow-y:auto}.zM8KKG_candidate{align-items:center;display:flex}.zM8KKG_candidateLabel{min-width:0;color:var(--dsw-alias-label-secondary);cursor:pointer;align-items:center;gap:7px;padding:4px 2px;font-size:12px;line-height:1.5;display:inline-flex}.zM8KKG_candidateLabel input{margin:0}.zM8KKG_candidateLabel:has(input:disabled){opacity:.55;cursor:default}.zM8KKG_candidateId{text-overflow:ellipsis;white-space:nowrap;font-family:var(--dsw-font-family-mono,monospace);overflow:hidden}.zM8KKG_candidateActions{justify-content:flex-end;align-items:center;gap:8px;display:flex}.zM8KKG_footer,.zM8KKG_editorFooter{border-top:1px solid var(--dsw-alias-border-l2);justify-content:flex-end;align-items:center;gap:8px;padding:12px 0 4px;display:flex}.zM8KKG_editorFooter{margin-top:8px}.zM8KKG_failed{min-width:0;color:var(--dsw-alias-label-error);flex:1;margin:0;font-size:12px;line-height:1.5}.zM8KKG_discard,.zM8KKG_save{appearance:none;font:inherit;cursor:pointer;border:1px solid #0000;border-radius:8px;padding:5px 14px;font-size:13px;line-height:1.5}.zM8KKG_discard{border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);background:0 0}.zM8KKG_discard:hover:not(:disabled){color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-dimmed)}.zM8KKG_save{background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-layer-3)}.zM8KKG_discard:disabled,.zM8KKG_save:disabled{opacity:.4;cursor:default}.zM8KKG_discard:focus-visible,.zM8KKG_save:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}@media (prefers-reduced-motion:reduce){.zM8KKG_card,.zM8KKG_chevron,.zM8KKG_chevronOpen{transition:none}}";
		const tagId$1 = "dsh-audiogen/settings-card.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$1) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-audiogen";
			tag.dataset.pluginCss = tagId$1;
			tag.textContent = css$1;
			document.head.appendChild(tag);
		}
		var settings_card_module_css_default = {
			"modelCatalogTools": "zM8KKG_modelCatalogTools",
			"headText": "zM8KKG_headText",
			"channelMain": "zM8KKG_channelMain",
			"modelInput": "zM8KKG_modelInput",
			"editorHeader": "zM8KKG_editorHeader",
			"channelHost": "zM8KKG_channelHost",
			"candidateHead": "zM8KKG_candidateHead",
			"customSettingsSummary": "zM8KKG_customSettingsSummary",
			"modelCategorySelect": "zM8KKG_modelCategorySelect",
			"candidate": "zM8KKG_candidate",
			"channelSection": "zM8KKG_channelSection",
			"select": "zM8KKG_select",
			"field": "zM8KKG_field",
			"modelRowRemove": "zM8KKG_modelRowRemove",
			"channelList": "zM8KKG_channelList",
			"channelMeta": "zM8KKG_channelMeta",
			"modelCatalogTitle": "zM8KKG_modelCatalogTitle",
			"modelCatalogMeta": "zM8KKG_modelCatalogMeta",
			"body": "zM8KKG_body",
			"modelRow": "zM8KKG_modelRow",
			"detectOk": "zM8KKG_detectOk",
			"readOnly": "zM8KKG_readOnly",
			"candidateList": "zM8KKG_candidateList",
			"chevronOpen": "zM8KKG_chevronOpen",
			"link": "zM8KKG_link",
			"description": "zM8KKG_description",
			"card": "zM8KKG_card",
			"name": "zM8KKG_name",
			"channelDotReady": "zM8KKG_channelDotReady",
			"candidateId": "zM8KKG_candidateId",
			"candidateTitle": "zM8KKG_candidateTitle",
			"pending": "zM8KKG_pending",
			"modelEmpty": "zM8KKG_modelEmpty",
			"editorTag": "zM8KKG_editorTag",
			"modelBadge": "zM8KKG_modelBadge",
			"channelEmpty": "zM8KKG_channelEmpty",
			"sectionHint": "zM8KKG_sectionHint",
			"linkButton": "zM8KKG_linkButton",
			"customSettingsBody": "zM8KKG_customSettingsBody",
			"label": "zM8KKG_label",
			"failed": "zM8KKG_failed",
			"save": "zM8KKG_save",
			"editorFooter": "zM8KKG_editorFooter",
			"channelDotWarn": "zM8KKG_channelDotWarn",
			"modelArrow": "zM8KKG_modelArrow",
			"editorTitle": "zM8KKG_editorTitle",
			"candidatePanel": "zM8KKG_candidatePanel",
			"modelRows": "zM8KKG_modelRows",
			"editorWrap": "zM8KKG_editorWrap",
			"channelBadge": "zM8KKG_channelBadge",
			"head": "zM8KKG_head",
			"channelAdd": "zM8KKG_channelAdd",
			"candidateLabel": "zM8KKG_candidateLabel",
			"sectionTitle": "zM8KKG_sectionTitle",
			"channelAction": "zM8KKG_channelAction",
			"channelRow": "zM8KKG_channelRow",
			"channelDanger": "zM8KKG_channelDanger",
			"modelCatalogHead": "zM8KKG_modelCatalogHead",
			"channelName": "zM8KKG_channelName",
			"chevron": "zM8KKG_chevron",
			"modelCatalog": "zM8KKG_modelCatalog",
			"channelAddRow": "zM8KKG_channelAddRow",
			"candidateActions": "zM8KKG_candidateActions",
			"sectionHeader": "zM8KKG_sectionHeader",
			"header": "zM8KKG_header",
			"footer": "zM8KKG_footer",
			"input": "zM8KKG_input",
			"channelEditor": "zM8KKG_channelEditor",
			"reset": "zM8KKG_reset",
			"discard": "zM8KKG_discard",
			"deleteConfirmText": "zM8KKG_deleteConfirmText",
			"addModel": "zM8KKG_addModel",
			"customSettings": "zM8KKG_customSettings"
		};
		//#endregion
		//#region src/client/SettingsCard.tsx
		/**
		* The dsh-audiogen settings card.
		*
		* Registers into the bundle page's `plugins.bundle.config` slot, so it opens
		* from Settings → Plugins → dsh-audiogen. It manages a list
		* of audio channels (each with API URL, per-channel secret, and model/voice
		* catalog), plus master switches.
		*
		* Channel management follows the DSH "Models" settings pattern: provider rows
		* with a status dot and edit/delete actions, and two equal-width add actions
		* ("Add provider" / "Add custom provider") below. Both add and edit open the
		* same inline editor card — provider select, API key, custom settings (API URL)
		* and a model catalog with "Fetch available models" discovery and per-row model editing.
		*/
		var AudioGenSettingsCardController = class {
			scope;
			form;
			channelsForm;
			constructor(scope) {
				this.scope = scope;
				this.form = new CardForm(scope, [
					booleanField("enabled"),
					booleanField("announceToAgent"),
					booleanField("allowAgentAudioGeneration"),
					textField("defaultModel"),
					booleanField("autoSaveToLibrary"),
					textField("maxConcurrentGenerations"),
					textField("enhanceModel")
				]);
				this.channelsForm = new ChannelsForm(scope);
			}
			projection() {
				const shell = this.form.shell();
				return {
					...shell,
					dirty: shell.dirty || this.channelsForm.snapshot().dirty,
					channels: this.channelsForm.snapshot(),
					enabled: this.form.field("enabled"),
					announceToAgent: this.form.field("announceToAgent"),
					allowAgentAudioGeneration: this.form.field("allowAgentAudioGeneration"),
					defaultModel: this.form.field("defaultModel"),
					autoSaveToLibrary: this.form.field("autoSaveToLibrary"),
					maxConcurrentGenerations: this.form.field("maxConcurrentGenerations"),
					enhanceModel: this.form.field("enhanceModel")
				};
			}
			inject() {
				const cardStore = this.form.bind(() => this.projection());
				this.channelsForm.subscribe(() => {
					cardStore.set(this.projection());
				});
				return {
					hooks: { audioGenSettingsCard: cardStore },
					channels: this.channelsForm.actions(),
					...this.form.actions()
				};
			}
		};
		const MODEL_CATEGORIES = [
			void 0,
			"tts",
			"music",
			"sfx",
			"voice_design",
			"voice_clone"
		];
		function newChannelId() {
			return `ch-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
		}
		/** Strip a draft before staging: empty rows removed, aliases default to ids. */
		function cleanModels(models) {
			const cleaned = models.map((model) => {
				const alias = model.alias.trim();
				const id = model.id.trim() === "" ? alias : model.id.trim();
				if (alias === "" && id === "") return void 0;
				return {
					alias: alias === "" ? id : alias,
					id,
					...model.category === void 0 ? {} : { category: model.category }
				};
			}).filter((model) => model !== void 0);
			return [...new Map(cleaned.map((model) => [model.alias, model])).values()];
		}
		/** Translate one key with interpolation (the injected `t` takes no values). */
		function tpl(t, key, values) {
			let text = t(key);
			if (values === void 0) return text;
			for (const [name, value] of Object.entries(values)) text = text.replaceAll(`{${name}}`, String(value));
			return text;
		}
		function rowsOf(models) {
			return models.map((model, index) => ({
				...model,
				rowKey: `m-${index}-${model.alias}-${model.id}`
			}));
		}
		function ChannelEditor(props) {
			const { t, writable, mode, presets } = props;
			const [presetId, setPresetId] = (0, react.useState)(mode.kind === "add-provider" ? presets[0]?.id ?? "" : "");
			const invited = (0, react.useMemo)(() => mode.kind === "add-provider" ? presets.find((preset) => preset.id === presetId) : void 0, [
				mode,
				presets,
				presetId
			]);
			const [name, setName] = (0, react.useState)(props.channel?.name ?? invited?.name ?? "");
			const [url, setUrl] = (0, react.useState)(props.channel?.apiUrl ?? invited?.apiUrl ?? "");
			const [models, setModels] = (0, react.useState)(rowsOf(props.channel?.models ?? invited?.models ?? []));
			const [key, setKey] = (0, react.useState)("");
			const [keyAction, setKeyAction] = (0, react.useState)("none");
			const [isDefault, setIsDefault] = (0, react.useState)(props.initiallyDefault);
			const [discovering, setDiscovering] = (0, react.useState)(false);
			const [discoverError, setDiscoverError] = (0, react.useState)(null);
			const [candidates, setCandidates] = (0, react.useState)(null);
			const [picked, setPicked] = (0, react.useState)(/* @__PURE__ */ new Set());
			const [sourceNote, setSourceNote] = (0, react.useState)(null);
			const usePreset = (preset) => {
				setPresetId(preset?.id ?? "");
				setName(preset?.name ?? "");
				setUrl(preset?.apiUrl ?? "");
				setModels(rowsOf(preset?.models ?? []));
				setKey("");
				setKeyAction("none");
			};
			const effectiveKeyHeld = props.keyHeld && keyAction !== "clear";
			const save = () => {
				const channel = {
					id: props.channel?.id ?? newChannelId(),
					preset: mode.kind === "edit" ? props.channel?.preset ?? "" : mode.kind === "add-custom" ? "" : invited?.id ?? "",
					name: name.trim(),
					apiUrl: url.trim(),
					models: cleanModels(models)
				};
				const stagedKey = key.trim() !== "" ? key.trim() : keyAction === "clear" ? "" : void 0;
				props.onSave(channel, stagedKey, isDefault);
			};
			const discoverable = url.trim() !== "" && (key.trim() !== "" || effectiveKeyHeld);
			const discover = async () => {
				if (!discoverable) return;
				setDiscovering(true);
				setDiscoverError(null);
				setSourceNote(null);
				try {
					const response = await fetch(MODEL_API.discover, {
						method: "POST",
						headers: { "content-type": "application/json" },
						body: JSON.stringify({
							channelId: props.channel?.id ?? "preview",
							preset: mode.kind === "add-provider" ? invited?.id ?? "" : props.channel?.preset ?? "",
							apiUrl: url.trim(),
							...key.trim() !== "" ? { apiKey: key.trim() } : {}
						})
					});
					const body = await response.json();
					if (body.ok !== true || body.models === void 0) throw new Error(body.message ?? `HTTP ${response.status}`);
					const known = new Set(models.map((model) => model.id.trim()).filter(Boolean));
					const found = body.models.map((model) => ({
						...model,
						id: model.id.trim()
					})).filter((model) => model.id !== "");
					if (found.length === 0) {
						setDiscoverError(t("channel.fetchEmpty"));
						return;
					}
					setCandidates(found);
					setPicked(new Set(found.filter((model) => !known.has(model.id)).map((model) => model.id)));
					setSourceNote(body.source ?? null);
				} catch (error) {
					setDiscoverError(error instanceof Error ? error.message : String(error));
				} finally {
					setDiscovering(false);
				}
			};
			const closeCandidates = () => {
				setCandidates(null);
				setPicked(/* @__PURE__ */ new Set());
			};
			const adoptCandidates = () => {
				if (candidates === null) return;
				const existing = [...models];
				const byId = new Map(existing.map((model, index) => [model.id.trim(), {
					model,
					index
				}]));
				for (const candidate of candidates) {
					const id = candidate.id.trim();
					if (id === "" || !picked.has(id)) continue;
					if (byId.has(id)) continue;
					byId.set(id, {
						model: {
							rowKey: `m-${Date.now()}-${existing.length}`,
							alias: candidate.alias,
							id,
							...candidate.category === void 0 ? {} : { category: candidate.category }
						},
						index: existing.length
					});
					existing.push(byId.get(id).model);
				}
				setModels(existing);
				closeCandidates();
			};
			const patchModel = (index, next) => {
				setModels(models.map((model, at) => at === index ? {
					...model,
					...next
				} : model));
			};
			const presetPlaceholder = invited?.apiUrl ?? t("channel.apiUrlPlaceholder");
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: settings_card_module_css_default.channelEditor,
				children: [
					mode.kind === "add-provider" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: settings_card_module_css_default.field,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
								className: settings_card_module_css_default.label,
								htmlFor: "audiogen-editor-provider",
								children: t("channel.provider")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
								id: "audiogen-editor-provider",
								className: settings_card_module_css_default.select,
								value: presetId,
								disabled: !writable,
								onChange: (event) => usePreset(presets.find((preset) => preset.id === event.target.value)),
								children: presets.map((preset) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: preset.id,
									children: preset.name
								}, preset.id))
							}),
							invited?.site !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("p", {
								className: settings_card_module_css_default.sectionHint,
								children: [
									t("channel.site"),
									": ",
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("a", {
										className: settings_card_module_css_default.link,
										href: invited.site,
										target: "_blank",
										rel: "noreferrer",
										children: invited.site
									})
								]
							}) : null
						]
					}) : null,
					mode.kind === "add-custom" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: settings_card_module_css_default.field,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: settings_card_module_css_default.label,
							children: t("channel.provider")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("p", {
							className: settings_card_module_css_default.sectionHint,
							children: [
								t("channel.providerCustom"),
								" — ",
								t("channel.providerCustomHint")
							]
						})]
					}) : null,
					mode.kind === "edit" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: settings_card_module_css_default.editorHeader,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: settings_card_module_css_default.editorTitle,
							children: props.channel?.name.trim() !== "" ? props.channel?.name : t("channels.untitled")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: settings_card_module_css_default.editorTag,
							children: mode.kind === "edit" ? t("channel.editTitle") : ""
						})]
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: settings_card_module_css_default.field,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							className: settings_card_module_css_default.label,
							htmlFor: "audiogen-editor-name",
							children: t("channel.name")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							id: "audiogen-editor-name",
							className: settings_card_module_css_default.input,
							value: name,
							placeholder: t("channel.namePlaceholder"),
							disabled: !writable,
							onChange: (event) => setName(event.target.value)
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: settings_card_module_css_default.field,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: settings_card_module_css_default.head,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
									className: settings_card_module_css_default.label,
									htmlFor: "audiogen-editor-key",
									children: t("channel.apiKey")
								}), effectiveKeyHeld && key.trim() === "" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: settings_card_module_css_default.reset,
									disabled: !writable,
									onClick: () => {
										setKeyAction("clear");
										setKey("");
									},
									children: t("channel.clearKey")
								}) : null]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								id: "audiogen-editor-key",
								className: settings_card_module_css_default.input,
								type: "password",
								value: key,
								autoComplete: "off",
								placeholder: effectiveKeyHeld ? "••••••••" : "",
								disabled: !writable,
								onChange: (event) => {
									setKey(event.target.value);
									if (event.target.value !== "") setKeyAction("none");
								}
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: settings_card_module_css_default.sectionHint,
								children: effectiveKeyHeld ? t("channel.apiKeyStoredHint") : t("channel.apiKeyHint")
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("details", {
						className: settings_card_module_css_default.customSettings,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("summary", {
							className: settings_card_module_css_default.customSettingsSummary,
							children: t("channel.customSettings")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.customSettingsBody,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: settings_card_module_css_default.field,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
										className: settings_card_module_css_default.label,
										htmlFor: "audiogen-editor-url",
										children: t("channel.apiUrl")
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										id: "audiogen-editor-url",
										className: settings_card_module_css_default.input,
										type: "text",
										value: url,
										placeholder: presetPlaceholder,
										disabled: !writable,
										onChange: (event) => setUrl(event.target.value)
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
										className: settings_card_module_css_default.sectionHint,
										children: t("channel.apiUrlHint")
									})
								]
							})
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModelCatalog, {
						t,
						writable,
						models,
						discoverable,
						discovering,
						discoverError,
						candidates,
						picked,
						sourceNote,
						onPatchModel: patchModel,
						onRemoveModel: (index) => setModels(models.filter((_model, at) => at !== index)),
						onAddModel: () => setModels([...models, {
							rowKey: `m-${Date.now()}-${models.length}`,
							alias: "",
							id: ""
						}]),
						onDiscover: () => void discover(),
						onTogglePicked: (id) => {
							setPicked((current) => {
								const next = new Set(current);
								if (!next.delete(id)) next.add(id);
								return next;
							});
						},
						onToggleAllPicked: () => {
							setPicked((current) => candidates !== null && candidates.length > 0 && candidates.every((candidate) => current.has(candidate.id)) ? /* @__PURE__ */ new Set() : new Set((candidates ?? []).map((candidate) => candidate.id)));
						},
						onAdopt: () => adoptCandidates(),
						onCloseCandidates: closeCandidates
					}),
					/stability/i.test(`${props.channel?.preset ?? invited?.id ?? presetId}|${url}`) ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: settings_card_module_css_default.sectionHint,
						children: t("channel.stabilityHint")
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
						className: settings_card_module_css_default.field,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: settings_card_module_css_default.label,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: isDefault,
									disabled: !writable,
									onChange: (event) => setIsDefault(event.target.checked)
								}),
								" ",
								t("channel.default")
							]
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: settings_card_module_css_default.editorFooter,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: settings_card_module_css_default.discard,
							onClick: props.onCancel,
							children: t("channel.cancel")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: settings_card_module_css_default.save,
							onClick: save,
							children: t("channel.save")
						})]
					})
				]
			});
		}
		function ModelCatalog(props) {
			const { t, writable, models, discoverable, discovering, candidates, picked } = props;
			const allPicked = candidates !== null && candidates.length > 0 && candidates.every((candidate) => picked.has(candidate.id));
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: settings_card_module_css_default.modelCatalog,
				"aria-label": t("channel.modelsTitle"),
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: settings_card_module_css_default.modelCatalogHead,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: settings_card_module_css_default.modelCatalogTitle,
							children: t("channel.modelsTitle")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: settings_card_module_css_default.modelCatalogMeta,
							children: models.length > 0 ? tpl(t, "channel.modelsCount", { n: models.length }) : t("channel.modelsNone")
						})] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: settings_card_module_css_default.linkButton,
							disabled: !writable || discovering || !discoverable,
							title: discoverable ? void 0 : t("channel.discoverNeedsUrlKey"),
							onClick: props.onDiscover,
							children: discovering ? t("channel.fetchingModels") : t("channel.fetchModels")
						})]
					}),
					models.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: settings_card_module_css_default.modelEmpty,
						children: t("channel.modelsEmpty")
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
						className: settings_card_module_css_default.modelRows,
						children: models.map((model, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
							className: settings_card_module_css_default.modelRow,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									className: `${settings_card_module_css_default.input} ${settings_card_module_css_default.modelInput}`,
									type: "text",
									value: model.alias,
									placeholder: t("channel.modelAlias"),
									"aria-label": `${t("channel.modelAlias")} ${index + 1}`,
									disabled: !writable,
									onChange: (event) => props.onPatchModel(index, { alias: event.target.value })
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: settings_card_module_css_default.modelArrow,
									"aria-hidden": "true",
									children: "→"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									className: `${settings_card_module_css_default.input} ${settings_card_module_css_default.modelInput}`,
									type: "text",
									value: model.id,
									placeholder: t("channel.modelId"),
									"aria-label": `${t("channel.modelId")} ${index + 1}`,
									disabled: !writable,
									onChange: (event) => props.onPatchModel(index, { id: event.target.value })
								}),
								/^stable-audio-/i.test(model.id) ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
									className: `${settings_card_module_css_default.select} ${settings_card_module_css_default.modelCategorySelect}`,
									value: "__stable-dual__",
									"aria-label": `${t("channel.modelCategory")} ${index + 1}`,
									disabled: true,
									title: t("channel.category.stableDualHint"),
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "__stable-dual__",
										children: t("channel.category.stableDual")
									})
								}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
									className: `${settings_card_module_css_default.select} ${settings_card_module_css_default.modelCategorySelect}`,
									value: model.category ?? "",
									"aria-label": `${t("channel.modelCategory")} ${index + 1}`,
									disabled: !writable,
									onChange: (event) => {
										const value = event.target.value;
										props.onPatchModel(index, value === "" ? { category: void 0 } : { category: value });
									},
									children: MODEL_CATEGORIES.map((category) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: category ?? "",
										children: category === void 0 ? t("channel.category.auto") : t(`channel.category.${category}`)
									}, category ?? "auto"))
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: settings_card_module_css_default.modelRowRemove,
									"aria-label": t("channel.removeModel"),
									disabled: !writable,
									onClick: () => props.onRemoveModel(index),
									children: "×"
								})
							]
						}, `${model.rowKey}-${index}`))
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: settings_card_module_css_default.modelCatalogTools,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: settings_card_module_css_default.addModel,
							disabled: !writable,
							onClick: props.onAddModel,
							children: t("channel.addModel")
						})
					}),
					props.sourceNote !== null && props.candidates !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: settings_card_module_css_default.detectOk,
						children: tpl(t, "channel.discoverSource", { source: props.sourceNote })
					}) : null,
					props.discoverError !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: settings_card_module_css_default.failed,
						children: props.discoverError
					}) : null,
					candidates === null ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: settings_card_module_css_default.candidatePanel,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: settings_card_module_css_default.candidateHead,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: settings_card_module_css_default.candidateTitle,
									children: tpl(t, "channel.candidates", { n: candidates.length })
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: settings_card_module_css_default.linkButton,
									onClick: props.onToggleAllPicked,
									children: allPicked ? t("channel.clearSelection") : t("channel.selectAll")
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
								className: settings_card_module_css_default.candidateList,
								children: candidates.map((candidate) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", {
									className: settings_card_module_css_default.candidate,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
										className: settings_card_module_css_default.candidateLabel,
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: picked.has(candidate.id),
												disabled: models.some((model) => model.id.trim() === candidate.id),
												onChange: () => props.onTogglePicked(candidate.id)
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: settings_card_module_css_default.candidateId,
												children: candidate.alias === candidate.id ? candidate.id : `${candidate.alias} (${candidate.id})`
											}),
											candidate.category !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: settings_card_module_css_default.modelBadge,
												children: t(`channel.category.${candidate.category}`)
											}) : null
										]
									})
								}, candidate.id))
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: settings_card_module_css_default.candidateActions,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: settings_card_module_css_default.discard,
									onClick: props.onCloseCandidates,
									children: t("channel.cancel")
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: settings_card_module_css_default.save,
									onClick: props.onAdopt,
									children: tpl(t, "channel.adoptSelected", { n: Array.from(picked).length })
								})]
							})
						]
					})
				]
			});
		}
		function AudioGenSettingsCard(props) {
			const { t } = props;
			const state = props.useAudioGenSettingsCard((snapshot) => snapshot);
			const [open, setOpen] = (0, react.useState)(false);
			const [editor, setEditor] = (0, react.useState)(null);
			const [presets, setPresets] = (0, react.useState)([]);
			const [presetLoading, setPresetLoading] = (0, react.useState)(false);
			const [presetError, setPresetError] = (0, react.useState)(null);
			const [confirmDeleteId, setConfirmDeleteId] = (0, react.useState)(null);
			const [llmModels, setLlmModels] = (0, react.useState)(null);
			const [llmModelsError, setLlmModelsError] = (0, react.useState)(null);
			const channels = state.channels.channels;
			const editingChannel = editor !== null && editor.kind === "edit" ? channels.find((channel) => channel.id === editor.channelId) : void 0;
			(0, react.useEffect)(() => {
				if (editor?.kind === "add-provider" && presets.length === 0 && presetError === null && !presetLoading) {
					setPresetLoading(true);
					setPresetError(null);
					fetch(PRESETS_API, { method: "POST" }).then(async (response) => {
						const body = await response.json();
						if (!response.ok || body.ok !== true || body.presets === void 0) throw new Error(body.message ?? `HTTP ${response.status}`);
						setPresets(body.presets);
					}).catch((error) => setPresetError(error instanceof Error ? error.message : String(error))).finally(() => setPresetLoading(false));
				}
			}, [
				editor,
				presets.length,
				presetError,
				presetLoading
			]);
			(0, react.useEffect)(() => {
				if (!open || llmModels !== null || llmModelsError !== null) return;
				fetch(LLM_MODELS_API, { method: "POST" }).then(async (response) => {
					const body = await response.json();
					if (!response.ok || body.ok !== true || body.providers === void 0) throw new Error(body.message ?? `HTTP ${response.status}`);
					setLlmModels(body.providers);
				}).catch((error) => setLlmModelsError(error instanceof Error ? error.message : String(error)));
			}, [
				open,
				llmModels,
				llmModelsError
			]);
			if (!state.available) return null;
			const blocked = !state.dirty || state.invalid || state.saving || state.channels.saving;
			const closeEditor = () => {
				setEditor(null);
			};
			const saveEditor = (channel, key, isDefault) => {
				const next = channels.some((candidate) => candidate.id === channel.id) ? channels.map((candidate) => candidate.id === channel.id ? channel : candidate) : [...channels, channel];
				props.channels.setChannels(next);
				if (key !== void 0) props.channels.setChannelKey(channel.id, key);
				if (isDefault) props.channels.setDefaultChannel(channel.id);
				closeEditor();
			};
			const removeChannel = (channel) => {
				const isDefault = channel.id === state.channels.defaultChannelId;
				const next = channels.filter((candidate) => candidate.id !== channel.id);
				props.channels.setChannels(next);
				if (isDefault && next.length > 0) props.channels.setDefaultChannel(next[0].id);
				setConfirmDeleteId(null);
				if (editor?.kind === "edit" && editor.channelId === channel.id) closeEditor();
			};
			const openAddProvider = () => {
				setPresetError(null);
				setEditor({ kind: "add-provider" });
			};
			const openAddCustom = () => {
				setPresetError(null);
				setEditor({ kind: "add-custom" });
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
				className: settings_card_module_css_default.card,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
					type: "button",
					className: settings_card_module_css_default.header,
					"aria-expanded": open,
					"aria-label": `${t(open ? "settings.collapse" : "settings.expand")}: ${t("settings.title")}`,
					onClick: () => {
						setOpen(!open);
					},
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: settings_card_module_css_default.headText,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: settings_card_module_css_default.name,
								children: t("settings.title")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: settings_card_module_css_default.description,
								children: t("settings.description")
							})]
						}),
						state.dirty ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: settings_card_module_css_default.pending,
							children: t("settings.unsaved")
						}) : null,
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: open ? settings_card_module_css_default.chevronOpen : settings_card_module_css_default.chevron,
							children: "▾"
						})
					]
				}), !open ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: settings_card_module_css_default.body,
					children: [
						!state.writable ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: settings_card_module_css_default.readOnly,
							role: "status",
							children: t("settings.readOnly")
						}) : null,
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
							className: settings_card_module_css_default.channelSection,
							"aria-label": t("channels.title"),
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: settings_card_module_css_default.sectionHeader,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
										className: settings_card_module_css_default.sectionTitle,
										children: t("channels.title")
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
										className: settings_card_module_css_default.sectionHint,
										children: t("channels.hint")
									})] })
								}),
								channels.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: settings_card_module_css_default.channelEmpty,
									children: t("channels.empty")
								}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
									className: settings_card_module_css_default.channelList,
									children: channels.map((channel) => {
										const keyHeld = state.channels.keySet[channel.id] === true;
										const ready = keyHeld && channel.models.length > 0;
										const isDefault = channel.id === state.channels.defaultChannelId;
										if (confirmDeleteId === channel.id) return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
											className: settings_card_module_css_default.channelRow,
											"data-action": true,
											children: [
												/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
													className: settings_card_module_css_default.deleteConfirmText,
													children: [
														t("channels.confirm"),
														": ",
														channel.name || t("channels.untitled")
													]
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
													type: "button",
													className: settings_card_module_css_default.channelDanger,
													disabled: !state.writable,
													onClick: () => removeChannel(channel),
													children: t("channels.confirm")
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
													type: "button",
													className: settings_card_module_css_default.channelAction,
													onClick: () => setConfirmDeleteId(null),
													children: t("channels.cancel")
												})
											]
										}, channel.id);
										return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
											className: settings_card_module_css_default.channelRow,
											children: [
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: ready ? settings_card_module_css_default.channelDotReady : settings_card_module_css_default.channelDotWarn,
													"aria-hidden": "true",
													title: t(ready ? "channels.statusReady" : "channels.statusIncomplete")
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
													type: "button",
													className: settings_card_module_css_default.channelMain,
													disabled: !state.writable,
													onClick: () => {
														setEditor({
															kind: "edit",
															channelId: channel.id
														});
													},
													children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: settings_card_module_css_default.channelName,
														children: isDefault ? `★ ${channel.name || t("channels.untitled")}` : channel.name || t("channels.untitled")
													}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
														className: settings_card_module_css_default.channelMeta,
														children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
															className: settings_card_module_css_default.channelHost,
															children: channel.apiUrl || "(no url)"
														}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
															className: settings_card_module_css_default.channelBadge,
															"data-warn": !keyHeld || channel.models.length === 0 ? "" : void 0,
															children: [
																keyHeld ? t("channels.keySet") : t("channels.keyMissing"),
																" · ",
																channel.models.length > 0 ? t("channels.modelCount", { n: channel.models.length }) : t("channels.noModels")
															]
														})]
													})]
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
													type: "button",
													className: settings_card_module_css_default.channelAction,
													onClick: () => {
														setEditor({
															kind: "edit",
															channelId: channel.id
														});
													},
													children: t("channels.edit")
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
													type: "button",
													className: settings_card_module_css_default.channelAction,
													"data-danger": true,
													onClick: () => setConfirmDeleteId(channel.id),
													children: t("channels.delete")
												})
											]
										}, channel.id);
									})
								}),
								presetError !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: settings_card_module_css_default.failed,
									children: presetError
								}) : null,
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: settings_card_module_css_default.channelAddRow,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: settings_card_module_css_default.channelAdd,
										disabled: !state.writable,
										onClick: openAddProvider,
										children: presetLoading ? t("channels.addProviderLoading") : t("channels.addProvider")
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: settings_card_module_css_default.channelAdd,
										disabled: !state.writable,
										onClick: openAddCustom,
										children: t("channels.addCustom")
									})]
								}),
								editor !== null ? editor.kind === "add-provider" && presets.length === 0 && presetError === null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: settings_card_module_css_default.sectionHint,
									children: presetLoading ? t("channels.addProviderLoading") : t("channels.addProviderFailed")
								}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: settings_card_module_css_default.editorWrap,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ChannelEditor, {
										t,
										writable: state.writable,
										mode: editor,
										channel: editingChannel,
										keyHeld: editor.kind === "edit" ? state.channels.keySet[editor.channelId] === true : false,
										presets,
										initiallyDefault: editor.kind === "edit" ? editor.channelId === state.channels.defaultChannelId : channels.length === 0,
										onCancel: closeEditor,
										onSave: saveEditor
									}, editor.kind === "edit" ? `edit-${editor.channelId}` : editor.kind)
								}) : null
							]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.field,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: settings_card_module_css_default.label,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("settings.enhanceModel") }),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
										className: settings_card_module_css_default.select,
										value: state.enhanceModel.text,
										disabled: !state.writable,
										onChange: (event) => props.edit("enhanceModel", event.target.value),
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: "",
												children: t("settings.enhanceModelDefault")
											}),
											llmModels !== null ? llmModels.map((option) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: `${option.provider}|${option.id}`,
												children: `${option.providerName} — ${option.name}${option.name !== option.id ? ` (${option.id})` : ""}`
											}, `${option.provider}|${option.id}`)) : null,
											llmModels !== null && state.enhanceModel.text !== "" && !llmModels.some((option) => `${option.provider}|${option.id}` === state.enhanceModel.text) ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: state.enhanceModel.text,
												children: state.enhanceModel.text
											}) : null
										]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: settings_card_module_css_default.sectionHint,
										children: t("settings.enhanceModelHint")
									}),
									llmModelsError !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: settings_card_module_css_default.failed,
										children: [
											t("settings.enhanceModelFailed"),
											": ",
											llmModelsError
										]
									}) : null
								]
							})
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.field,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: settings_card_module_css_default.label,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: state.enabled.text === "true" || state.enabled.text === "",
										disabled: !state.writable,
										onChange: (event) => props.edit("enabled", String(event.target.checked))
									}),
									" ",
									t("settings.enabled")
								]
							})
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.field,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: settings_card_module_css_default.label,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: state.announceToAgent.text === "true" || state.announceToAgent.text === "",
										disabled: !state.writable,
										onChange: (event) => props.edit("announceToAgent", String(event.target.checked))
									}),
									" ",
									t("settings.announceToAgent")
								]
							})
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.field,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: settings_card_module_css_default.label,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: state.allowAgentAudioGeneration.text === "true" || state.allowAgentAudioGeneration.text === "",
										disabled: !state.writable,
										onChange: (event) => props.edit("allowAgentAudioGeneration", String(event.target.checked))
									}),
									" ",
									t("settings.allowAgentAudio")
								]
							})
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.field,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: settings_card_module_css_default.label,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: state.autoSaveToLibrary.text === "true",
										disabled: !state.writable,
										onChange: (event) => props.edit("autoSaveToLibrary", String(event.target.checked))
									}),
									" ",
									t("settings.autoSaveLibrary")
								]
							})
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.field,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: settings_card_module_css_default.label,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("settings.maxConcurrent") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									type: "number",
									min: "1",
									max: "20",
									className: settings_card_module_css_default.input,
									value: state.maxConcurrentGenerations.text,
									disabled: !state.writable,
									onChange: (event) => {
										const raw = event.target.value;
										const parsed = Number(raw);
										const value = raw === "" || !Number.isFinite(parsed) ? "" : String(Math.max(1, Math.min(20, Math.floor(parsed))));
										props.edit("maxConcurrentGenerations", value);
									}
								})]
							})
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: settings_card_module_css_default.footer,
							children: [
								state.failed ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: settings_card_module_css_default.failed,
									children: "Save failed"
								}) : null,
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: settings_card_module_css_default.discard,
									disabled: !state.dirty || state.saving,
									onClick: () => props.discard(),
									children: t("settings.discard")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: settings_card_module_css_default.save,
									disabled: blocked,
									onClick: () => {
										props.save();
										props.channels.commit();
									},
									children: state.saving ? t("settings.saving") : t("settings.save")
								})
							]
						})
					]
				})]
			});
		}
		//#endregion
		//#region \0dsh-css:/Users/daniilvasin/Desktop/dsh-audiogen-eng-ru/src/client/audio-toolview.module.css.mjs
		const css = ".utaWaq_root{border:1px solid var(--dsw-color-border,#e5e7eb);background:var(--dsw-color-surface,#fff);border-radius:10px;min-width:0;padding:10px 12px;display:block}.utaWaq_header{align-items:center;gap:8px;font-weight:600;display:flex}.utaWaq_icon{color:var(--dsw-alias-label-secondary,#6b7280)}.utaWaq_status{color:var(--dsw-alias-label-caption,#9ca3af);margin-left:auto;font-size:12px;font-weight:400}.utaWaq_message{color:var(--dsw-alias-label-secondary,#6b7280);white-space:pre-wrap;margin:6px 0 0;font-size:13px}.utaWaq_error{color:#b91c1c;margin:6px 0 0}.utaWaq_audios{gap:8px;margin-top:8px;display:grid}.utaWaq_audioRow{align-items:center;gap:8px;display:flex}.utaWaq_audio{flex:1;width:100%;min-width:0;height:36px}.utaWaq_download{color:#2563eb;white-space:nowrap;font-size:12px;text-decoration:none}.utaWaq_empty{color:var(--dsw-alias-label-caption,#9ca3af);font-size:13px}";
		const tagId = "dsh-audiogen/audio-toolview.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-audiogen";
			tag.dataset.pluginCss = tagId;
			tag.textContent = css;
			document.head.appendChild(tag);
		}
		var audio_toolview_module_css_default = {
			"audio": "utaWaq_audio",
			"download": "utaWaq_download",
			"audioRow": "utaWaq_audioRow",
			"status": "utaWaq_status",
			"message": "utaWaq_message",
			"header": "utaWaq_header",
			"root": "utaWaq_root",
			"error": "utaWaq_error",
			"audios": "utaWaq_audios",
			"empty": "utaWaq_empty",
			"icon": "utaWaq_icon"
		};
		//#endregion
		//#region src/client/audio-toolview.tsx
		function isSettled(block) {
			return typeof block === "object" && block !== null && "content" in block;
		}
		function textOf(block) {
			if (!isSettled(block)) return "";
			return (block.content ?? []).filter((content) => content.type === "text" && typeof content.text === "string").map((content) => content.text).join("\n");
		}
		function parseResult(block) {
			const text = textOf(block);
			if (text === "") return {
				status: "running",
				message: "Generating audio…",
				audio: []
			};
			try {
				const parsed = JSON.parse(text);
				return {
					status: parsed.status ?? "completed",
					message: parsed.message ?? "",
					audio: Array.isArray(parsed.audio) ? parsed.audio.filter((item) => {
						return typeof item === "object" && item !== null && typeof item.url === "string";
					}) : [],
					...typeof parsed.error === "string" ? { error: parsed.error } : {}
				};
			} catch {
				return {
					status: "completed",
					message: text,
					audio: []
				};
			}
		}
		function statusLabel(status) {
			if (status === "running" || status === "queued") return "Generating";
			if (status === "failed") return "Generation failed";
			if (status === "cancelled") return "Cancelled";
			return "Audio result";
		}
		function mimeExt(mime) {
			if (mime.includes("wav")) return "wav";
			if (mime.includes("flac")) return "flac";
			if (mime.includes("ogg")) return "ogg";
			if (mime.includes("mp4") || mime.includes("m4a")) return "m4a";
			return "mp3";
		}
		function registerAudioToolviews(ctx) {
			const AudioToolView = (props) => {
				const result = (0, react.useMemo)(() => parseResult(props.block), [props.block]);
				const [active, setActive] = (0, react.useState)(null);
				(0, react.useEffect)(() => {
					setActive(null);
				}, [props.callId]);
				const title = props.toolName === "generate_audio" ? "Generate audio" : props.toolName;
				return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
					className: audio_toolview_module_css_default.root,
					"data-state": result.status,
					"data-tool": props.toolName,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("header", {
							className: audio_toolview_module_css_default.header,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: audio_toolview_module_css_default.icon,
									"aria-hidden": "true",
									children: "♫"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: title }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: audio_toolview_module_css_default.status,
									children: statusLabel(result.status)
								})
							]
						}),
						result.message !== "" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: audio_toolview_module_css_default.message,
							children: result.message
						}),
						result.error !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: audio_toolview_module_css_default.error,
							children: result.error
						}),
						result.audio.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: audio_toolview_module_css_default.audios,
							children: result.audio.map((audio, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: audio_toolview_module_css_default.audioRow,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("audio", {
									className: audio_toolview_module_css_default.audio,
									controls: true,
									preload: "metadata",
									src: audio.url,
									onPlay: () => setActive(audio.url)
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("a", {
									className: audio_toolview_module_css_default.download,
									href: audio.url,
									download: `generated-${index + 1}.${mimeExt(audio.mime)}`,
									children: "Download"
								})]
							}, audio.id ?? audio.url))
						}),
						result.audio.length === 0 && result.status !== "running" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: audio_toolview_module_css_default.empty,
							children: "No playable audio was returned."
						})
					]
				});
			};
			ctx.slots.inject("tool.call.toolview", function* () {
				yield ctx.slots.register({
					name: "tool.call.toolview",
					key: "generate_audio"
				}, AudioToolView);
			});
		}
		//#endregion
		//#region src/client/index.ts
		const NS = "dsh-audiogen";
		const inject = [
			"slots",
			"locale",
			"connection",
			"sessions"
		];
		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(NS, "en", en), "dsh-audiogen: english dictionary");
			ctx.effect(() => ctx.locale.register(NS, "ru", ru), "dsh-audiogen: russian dictionary");
			registerAudioToolviews(ctx);
			const scope = bindAudiogenScope(ctx.get("connection")?.isLoopback === true ? (input, init) => fetch(input, init) : () => {
				throw new Error("settings bridge is loopback-only");
			});
			ctx.effect(() => {
				const disposers = [ctx.on("connection/reset", () => {
					scope.load();
				})];
				return () => {
					for (const dispose of disposers) dispose();
				};
			}, "dsh-audiogen: settings scope invalidation");
			const settingsCard = new AudioGenSettingsCardController(scope);
			ctx.slots.inject("plugins.bundle.config", () => ctx.slots.register({
				name: "plugins.bundle.config",
				key: "dsh-audiogen",
				locale: NS,
				inject: () => settingsCard.inject()
			}, AudioGenSettingsCard));
			const UI_DISPOSER_KEY = Symbol.for("dsh-audiogen:ui-disposer");
			const uiRegistry = globalThis;
			let uiDisposer;
			const mountUi = () => {
				if (uiDisposer !== void 0) return;
				const staleDisposer = uiRegistry[UI_DISPOSER_KEY];
				if (staleDisposer !== void 0) try {
					staleDisposer();
				} catch (error) {
					console.warn("[dsh-audiogen] previous instance dispose failed:", error);
				}
				const controller = new AudioGenController();
				const api = new AudiogenApi();
				const disposers = [];
				try {
					disposers.push(mountSidebarEntry(controller, tt("entry.label"), tt("entry.tooltip")));
					disposers.push(mountPanel(controller, api, scope));
				} catch (error) {
					console.warn("[dsh-audiogen] mount failed:", error);
				}
				let wasOpen = controller.getSnapshot().panelOpen;
				disposers.push(controller.subscribe(() => {
					const open = controller.getSnapshot().panelOpen;
					if (open && !wasOpen) scope.load();
					wasOpen = open;
				}));
				const refreshWhenVisible = () => {
					if (document.visibilityState === "visible") scope.load();
				};
				document.addEventListener("visibilitychange", refreshWhenVisible);
				disposers.push(() => document.removeEventListener("visibilitychange", refreshWhenVisible));
				const disposeAll = () => {
					for (const dispose of disposers.splice(0)) dispose();
					if (uiRegistry[UI_DISPOSER_KEY] === disposeAll) delete uiRegistry[UI_DISPOSER_KEY];
				};
				uiDisposer = disposeAll;
				uiRegistry[UI_DISPOSER_KEY] = disposeAll;
			};
			const unmountUi = () => {
				const dispose = uiDisposer;
				uiDisposer = void 0;
				dispose?.();
			};
			const syncEnabled = () => {
				const snapshot = scope.getSnapshot();
				if (snapshot.status === "ready" ? snapshot.value?.enabled ?? true : snapshot.status === "unavailable") mountUi();
				else unmountUi();
			};
			scope.subscribe(syncEnabled);
			syncEnabled();
		}
		//#endregion
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map