import '@picocss/pico'
import PropTypes from 'prop-types'
import { useState, useEffect } from 'react'
import {
  getUserConfig,
  setUserConfig,
  ThemeMode,
  openRouterApiModelKeys,
  Models,
} from '../config/index.mjs'
import { Tab, TabList, TabPanel, Tabs } from 'react-tabs'
import 'react-tabs/style/react-tabs.css'
import './styles.scss'
import { useTranslation } from 'react-i18next'
import { getPreferredLanguageKey } from '../config/index.mjs'
import { useWindowTheme } from '../hooks/use-window-theme.mjs'
import { isMobile } from '../utils/index.mjs'
import { getCustomPrompts } from '../services/custom-prompts.mjs'
import PromptsManagePart from './sections/PromptsManagePart'

function ModelRow({ label, buttonLabel, onClick, dimmed, buttonStyle }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '4px 0',
        fontSize: '13px',
        ...(dimmed ? { color: '#999' } : {}),
      }}
    >
      <span>{label}</span>
      <button
        type="button"
        onClick={onClick}
        style={{ fontSize: '11px', padding: '2px 8px', cursor: 'pointer', ...buttonStyle }}
      >
        {buttonLabel}
      </button>
    </div>
  )
}

ModelRow.propTypes = {
  label: PropTypes.string,
  buttonLabel: PropTypes.string,
  onClick: PropTypes.func,
  dimmed: PropTypes.bool,
  buttonStyle: PropTypes.object,
}

function Popup() {
  const { i18n } = useTranslation()
  const [config, setConfig] = useState(null)
  const [tabIndex, setTabIndex] = useState(0)
  const [prompts, setPrompts] = useState([])
  const [newModelId, setNewModelId] = useState('')
  const theme = useWindowTheme()

  const loadPrompts = () => getCustomPrompts().then(setPrompts)

  useEffect(() => {
    getPreferredLanguageKey().then((lang) => {
      i18n.changeLanguage(lang)
    })
    getUserConfig().then(setConfig)
    loadPrompts()
  }, [])

  useEffect(() => {
    if (!config) return
    document.documentElement.dataset.theme = config.themeMode === 'auto' ? theme : config.themeMode
  }, [config?.themeMode, theme])

  const updateConfig = (updates) => {
    setConfig((prev) => ({ ...prev, ...updates }))
    setUserConfig(updates)
  }

  const handleAddModel = () => {
    const id = newModelId.trim()
    if (!id) return
    if (openRouterApiModelKeys.includes(id)) return
    if (config.customModelIds?.includes(id)) return
    const customModelIds = [...(config.customModelIds || []), id]
    updateConfig({ customModelIds })
    setNewModelId('')
  }

  const handleDeleteModel = (id) => {
    const customModelIds = (config.customModelIds || []).filter((m) => m !== id)
    const updates = { customModelIds }
    if (config.modelName === id) {
      const visiblePresets = openRouterApiModelKeys.filter(
        (k) => !(config.hiddenPresetModelKeys || []).includes(k),
      )
      updates.modelName = visiblePresets[0] || customModelIds[0] || openRouterApiModelKeys[0]
    }
    updateConfig(updates)
  }

  const handleHidePresetModel = (key) => {
    const hidden = [...(config.hiddenPresetModelKeys || []), key]
    const visiblePresets = openRouterApiModelKeys.filter((k) => !hidden.includes(k))
    const remainingCustom = config.customModelIds || []
    if (visiblePresets.length === 0 && remainingCustom.length === 0) return
    const updates = { hiddenPresetModelKeys: hidden }
    if (config.modelName === key) {
      updates.modelName = visiblePresets[0] || remainingCustom[0]
    }
    updateConfig(updates)
  }

  const handleRestorePresetModel = (key) => {
    const hidden = (config.hiddenPresetModelKeys || []).filter((k) => k !== key)
    updateConfig({ hiddenPresetModelKeys: hidden })
  }

  if (!config) return null

  const visiblePresetKeys = openRouterApiModelKeys.filter(
    (key) => !(config.hiddenPresetModelKeys || []).includes(key),
  )

  const search = new URLSearchParams(window.location.search)
  const popup = !isMobile() && search.get('popup')

  return (
    <div className={popup === 'true' ? 'container-popup-mode' : 'container-page-mode'}>
      <Tabs
        selectedTabClassName="popup-tab--selected"
        selectedIndex={tabIndex}
        onSelect={(index) => setTabIndex(index)}
      >
        <TabList>
          <Tab className="popup-tab">设置</Tab>
          <Tab className="popup-tab">提示词管理</Tab>
        </TabList>

        <TabPanel>
          {/* OpenRouter API Key */}
          <label>
            <legend>OpenRouter API Key</legend>
            <span style={{ display: 'flex', gap: '5px' }}>
              <input
                type="password"
                value={config.openRouterApiKey}
                placeholder="sk-or-..."
                onChange={(e) => updateConfig({ openRouterApiKey: e.target.value })}
              />
              <a
                href="https://openrouter.ai/keys"
                target="_blank"
                rel="nofollow noopener noreferrer"
              >
                <button type="button" style={{ whiteSpace: 'nowrap' }}>
                  获取
                </button>
              </a>
            </span>
          </label>

          {/* 模型选择 */}
          <label>
            <legend>模型</legend>
            <select required onChange={(e) => updateConfig({ modelName: e.target.value })}>
              <optgroup label="预设模型">
                {visiblePresetKeys.map((key) => (
                  <option key={key} value={key} selected={key === config.modelName}>
                    {Models[key]?.desc || key}
                  </option>
                ))}
              </optgroup>
              {config.customModelIds?.length > 0 && (
                <optgroup label="自定义模型">
                  {config.customModelIds.map((id) => (
                    <option key={id} value={id} selected={id === config.modelName}>
                      {id}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </label>

          {/* 自定义模型 ID 添加 */}
          <label>
            <legend>添加自定义模型</legend>
            <span style={{ display: 'flex', gap: '5px' }}>
              <input
                placeholder="如: meta/llama-4-maverick"
                value={newModelId}
                onChange={(e) => setNewModelId(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddModel()}
              />
              <button type="button" onClick={handleAddModel} style={{ whiteSpace: 'nowrap' }}>
                添加
              </button>
            </span>
          </label>

          {/* 预设模型管理 */}
          {visiblePresetKeys.length > 0 && (
            <div style={{ marginBottom: '10px' }}>
              <legend style={{ fontSize: '13px', marginBottom: '4px' }}>预设模型</legend>
              {visiblePresetKeys.map((key) => (
                <ModelRow
                  key={key}
                  label={Models[key]?.desc || key}
                  buttonLabel="隐藏"
                  onClick={() => handleHidePresetModel(key)}
                  buttonStyle={{ color: '#888', borderColor: '#ccc' }}
                />
              ))}
            </div>
          )}

          {/* 已隐藏的预设模型 */}
          {config.hiddenPresetModelKeys.length > 0 && (
            <div style={{ marginBottom: '10px' }}>
              <legend style={{ fontSize: '13px', marginBottom: '4px', color: '#888' }}>
                已隐藏的预设模型
              </legend>
              {config.hiddenPresetModelKeys.map((key) => (
                <ModelRow
                  key={key}
                  label={Models[key]?.desc || key}
                  buttonLabel="恢复"
                  onClick={() => handleRestorePresetModel(key)}
                  dimmed
                />
              ))}
            </div>
          )}

          {/* 自定义模型列表 */}
          {config.customModelIds?.length > 0 && (
            <div style={{ marginBottom: '10px' }}>
              <legend style={{ fontSize: '13px', marginBottom: '4px' }}>自定义模型</legend>
              {config.customModelIds.map((id) => (
                <ModelRow
                  key={id}
                  label={id}
                  buttonLabel="删除"
                  onClick={() => handleDeleteModel(id)}
                  buttonStyle={{ color: '#c00', borderColor: '#fcc' }}
                />
              ))}
            </div>
          )}

          {/* Reasoning Effort */}
          <label>
            <legend>Reasoning Effort: {['Low', 'Medium', 'High'][config.reasoningEffort]}</legend>
            <input
              type="range"
              min="0"
              max="2"
              step="1"
              value={config.reasoningEffort}
              onChange={(e) => updateConfig({ reasoningEffort: parseInt(e.target.value) })}
            />
          </label>

          {/* 默认提示词 */}
          <label>
            <legend>默认提示词</legend>
            <select onChange={(e) => updateConfig({ selectedPromptId: e.target.value || null })}>
              <option value="" selected={!config.selectedPromptId}>
                无（使用默认）
              </option>
              {prompts.map((p) => (
                <option key={p.id} value={p.id} selected={p.id === config.selectedPromptId}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          {/* 主题 */}
          <label>
            <legend>主题</legend>
            <select required onChange={(e) => updateConfig({ themeMode: e.target.value })}>
              {Object.entries(ThemeMode).map(([key, val]) => (
                <option key={key} value={key} selected={key === config.themeMode}>
                  {val}
                </option>
              ))}
            </select>
          </label>

          {/* Temperature */}
          <label>
            <legend>Temperature: {config.temperature}</legend>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={config.temperature}
              onChange={(e) => updateConfig({ temperature: parseFloat(e.target.value) })}
            />
          </label>
        </TabPanel>

        <TabPanel>
          <PromptsManagePart onPromptsChange={loadPrompts} />
        </TabPanel>
      </Tabs>
    </div>
  )
}

export default Popup
