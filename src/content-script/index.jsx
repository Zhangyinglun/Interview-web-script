import './styles.scss'
import { render } from 'preact'
import { getPreferredLanguageKey, getUserConfig } from '../config/index.mjs'
import { createElementAtPosition, getClientPosition } from '../utils'
import { getCoreContentText } from '../utils/get-core-content-text.mjs'
import FloatingToolbar from '../components/FloatingToolbar'
import Browser from 'webextension-polyfill'
import '../_locales/i18n-react'
import { changeLanguage } from 'i18next'
import { initSession } from '../services/init-session.mjs'
import { getPreferredLanguage } from '../config/language.mjs'
import { buildPromptText } from '../services/custom-prompts.mjs'
import { PromptSelector } from '../components/PromptSelector'

// 采集模式：无选择文本时从页面获取的内容类型
// 可选: 'allTextVisible' | 'allTextAll' | 'allHtml' | 'coreText'
// - allTextVisible: 仅可见文本（document.body.innerText）
// - allTextAll: 全部文本（包含隐藏/脚本，document.documentElement.textContent）
// - allHtml: 完整HTML（document.documentElement.outerHTML）
// - coreText: 旧的"主内容提取"逻辑（getCoreContentText）
const ONE_CLICK_CAPTURE_MODE = 'allTextVisible'

function getPageContentByMode(mode = ONE_CLICK_CAPTURE_MODE) {
  try {
    switch (mode) {
      case 'allHtml':
        return document.documentElement.outerHTML
      case 'allTextAll':
        return document.documentElement.textContent
      case 'coreText':
        return getCoreContentText()
      case 'allTextVisible':
      default:
        return document.body.innerText
    }
  } catch (e) {
    console.warn('getPageContentByMode error, fallback to coreText', e)
    try {
      return getCoreContentText()
    } catch (_) {
      return document.body?.innerText || ''
    }
  }
}

let toolbarContainer
let persistentToolbarContainer
const deleteToolbar = () => {
  if (toolbarContainer && toolbarContainer.className === 'chatgptbox-toolbar-container')
    toolbarContainer.remove()
}

const createSelectionTools = async (toolbarContainer, selection, isPageContent = false) => {
  toolbarContainer.className = 'chatgptbox-toolbar-container'
  const userConfig = await getUserConfig()
  render(
    <FloatingToolbar
      session={initSession({
        modelName: userConfig.modelName,
        apiMode: userConfig.apiMode,
        extraCustomModelName: userConfig.customModelName,
      })}
      selection={selection}
      container={toolbarContainer}
      dockable={true}
      isPageContent={isPageContent}
    />,
    toolbarContainer,
  )
}

const createPersistentToolbar = async () => {
  const position = { x: window.innerWidth - 80, y: window.innerHeight - 100 }
  persistentToolbarContainer = createElementAtPosition(position.x, position.y)
  persistentToolbarContainer.className = 'chatgptbox-persistent-toolbar'
  persistentToolbarContainer.style.position = 'fixed'
  persistentToolbarContainer.style.zIndex = '9999'

  const userConfig = await getUserConfig()

  let promptSelectorContainer = null

  const closePromptSelector = () => {
    if (promptSelectorContainer) {
      promptSelectorContainer.remove()
      promptSelectorContainer = null
    }
  }

  const handlePromptSelect = async (selectedPrompt) => {
    closePromptSelector()

    const selection = window
      .getSelection()
      ?.toString()
      .trim()
      .replace(/^-+|-+$/g, '')
    let content = selection
    let isPageContent = false

    if (!content) {
      content = getPageContentByMode()
      isPageContent = true
    }

    if (!content) return

    const preferred = await getPreferredLanguage()
    const promptText = buildPromptText(selectedPrompt.prompt, content, preferred)

    document.querySelectorAll('.chatgptbox-toolbar-container').forEach((e) => e.remove())

    const toolbarPosition = {
      x: Math.max(20, persistentToolbarContainer.offsetLeft - 320),
      y: Math.max(20, persistentToolbarContainer.offsetTop - 220),
    }
    const container = createElementAtPosition(toolbarPosition.x, toolbarPosition.y)
    container.className = 'chatgptbox-toolbar-container-not-queryable'

    const freshConfig = await getUserConfig()
    render(
      <FloatingToolbar
        session={initSession({
          modelName: freshConfig.modelName,
          apiMode: freshConfig.apiMode,
          extraCustomModelName: freshConfig.customModelName,
        })}
        selection={isPageContent ? '' : content}
        container={container}
        dockable={false}
        triggered={true}
        closeable={true}
        prompt={promptText}
      />,
      container,
    )
  }

  const handleToolbarClick = async () => {
    if (promptSelectorContainer) {
      closePromptSelector()
      return
    }

    document.querySelectorAll('.chatgptbox-toolbar-container').forEach((e) => e.remove())

    promptSelectorContainer = document.createElement('div')
    document.body.appendChild(promptSelectorContainer)

    const btnRect = persistentToolbarContainer.getBoundingClientRect()
    const selectorX = Math.max(20, btnRect.left - 200)
    const selectorY = Math.max(20, btnRect.top - 200)
    promptSelectorContainer.style.position = 'fixed'
    promptSelectorContainer.style.left = `${selectorX}px`
    promptSelectorContainer.style.top = `${selectorY}px`
    promptSelectorContainer.style.zIndex = '10001'

    render(
      <PromptSelector onSelect={handlePromptSelect} onClose={closePromptSelector} />,
      promptSelectorContainer,
    )
  }

  render(
    <FloatingToolbar
      session={initSession({
        modelName: userConfig.modelName,
        apiMode: userConfig.apiMode,
        extraCustomModelName: userConfig.customModelName,
      })}
      selection=""
      container={persistentToolbarContainer}
      dockable={false}
      isPersistent={true}
      onToolbarClick={handleToolbarClick}
    />,
    persistentToolbarContainer,
  )
}

async function prepareForSelectionTools() {
  // Create the persistent toolbar on page load
  await createPersistentToolbar()

  // Keep the original selection behavior for backward compatibility
  document.addEventListener('mouseup', (e) => {
    if (persistentToolbarContainer && persistentToolbarContainer.contains(e.target)) return
    if (toolbarContainer && toolbarContainer.contains(e.target)) return
    const selectionElement =
      window.getSelection()?.rangeCount > 0 &&
      window.getSelection()?.getRangeAt(0).endContainer.parentElement
    if (toolbarContainer && selectionElement && toolbarContainer.contains(selectionElement)) return

    deleteToolbar()
    setTimeout(async () => {
      const selection = window
        .getSelection()
        ?.toString()
        .trim()
        .replace(/^-+|-+$/g, '')
      if (selection) {
        let position

        const config = await getUserConfig()
        if (!config.selectionToolsNextToInputBox) position = { x: e.pageX + 20, y: e.pageY + 20 }
        else {
          const inputElement = selectionElement.querySelector('input, textarea')
          if (inputElement) {
            position = getClientPosition(inputElement)
            position = {
              x: position.x + window.scrollX + inputElement.offsetWidth + 50,
              y: e.pageY + 30,
            }
          } else {
            position = { x: e.pageX + 20, y: e.pageY + 20 }
          }
        }
        toolbarContainer = createElementAtPosition(position.x, position.y)
        await createSelectionTools(toolbarContainer, selection, false)
      }
    })
  })
  document.addEventListener('mousedown', (e) => {
    if (persistentToolbarContainer && persistentToolbarContainer.contains(e.target)) return
    if (toolbarContainer && toolbarContainer.contains(e.target)) return

    document.querySelectorAll('.chatgptbox-toolbar-container').forEach((e) => e.remove())
  })
  document.addEventListener('keydown', (e) => {
    if (
      toolbarContainer &&
      !toolbarContainer.contains(e.target) &&
      (e.target.nodeName === 'INPUT' || e.target.nodeName === 'TEXTAREA')
    ) {
      setTimeout(() => {
        if (!window.getSelection()?.toString().trim()) deleteToolbar()
      })
    }
  })
}

async function prepareForSelectionToolsTouch() {
  document.addEventListener('touchend', (e) => {
    if (toolbarContainer && toolbarContainer.contains(e.target)) return
    if (
      toolbarContainer &&
      window.getSelection()?.rangeCount > 0 &&
      toolbarContainer.contains(window.getSelection()?.getRangeAt(0).endContainer.parentElement)
    )
      return

    deleteToolbar()
    setTimeout(() => {
      const selection = window
        .getSelection()
        ?.toString()
        .trim()
        .replace(/^-+|-+$/g, '')
      if (selection) {
        toolbarContainer = createElementAtPosition(
          e.changedTouches[0].pageX + 20,
          e.changedTouches[0].pageY + 20,
        )
        createSelectionTools(toolbarContainer, selection)
      }
    })
  })
  document.addEventListener('touchstart', (e) => {
    if (toolbarContainer && toolbarContainer.contains(e.target)) return

    document.querySelectorAll('.chatgptbox-toolbar-container').forEach((e) => e.remove())
  })
}

async function run() {
  await getPreferredLanguageKey().then((lang) => {
    changeLanguage(lang)
  })
  Browser.runtime.onMessage.addListener(async (message) => {
    if (message.type === 'CHANGE_LANG') {
      const data = message.data
      changeLanguage(data.lang)
    }
  })

  prepareForSelectionTools()
  prepareForSelectionToolsTouch()
}

run()
