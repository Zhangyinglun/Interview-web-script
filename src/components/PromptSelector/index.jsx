import { useState, useEffect, useRef } from 'preact/hooks'
import PropTypes from 'prop-types'
import { getCustomPrompts } from '../../services/custom-prompts.mjs'

export function PromptSelector({ onSelect, onClose }) {
  const [prompts, setPrompts] = useState([])
  const ref = useRef(null)

  useEffect(() => {
    getCustomPrompts().then(setPrompts)
  }, [])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [onClose])

  return (
    <div
      ref={ref}
      style={{
        position: 'fixed',
        background: 'var(--chatgptbox-color-bg-secondary, #fff)',
        border: '1px solid var(--chatgptbox-color-border, #ddd)',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        minWidth: '180px',
        maxWidth: '280px',
        zIndex: 10001,
        padding: '4px 0',
      }}
    >
      {prompts.map((p) => (
        <div
          key={p.id}
          onClick={() => {
            onSelect(p)
            onClose()
          }}
          style={{
            padding: '8px 16px',
            cursor: 'pointer',
            fontSize: '14px',
            color: 'var(--chatgptbox-color-text, #333)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--chatgptbox-color-bg-hover, #f5f5f5)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent'
          }}
        >
          {p.name}
        </div>
      ))}
      {prompts.length === 0 && (
        <div style={{ padding: '8px 16px', fontSize: '13px', color: '#999' }}>暂无提示词</div>
      )}
    </div>
  )
}

PromptSelector.propTypes = {
  onSelect: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
}

export default PromptSelector
