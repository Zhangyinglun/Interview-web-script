import { useState, useEffect } from 'react'
import {
  getCustomPrompts,
  addPrompt,
  updatePrompt,
  deletePrompt,
} from '../../services/custom-prompts.mjs'

export function PromptsManagePart() {
  const [prompts, setPrompts] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [editPrompt, setEditPrompt] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPrompt, setNewPrompt] = useState('')

  const loadPrompts = () => getCustomPrompts().then(setPrompts)

  useEffect(() => {
    loadPrompts()
  }, [])

  const handleAdd = async () => {
    if (!newName.trim() || !newPrompt.trim()) return
    await addPrompt(newName.trim(), newPrompt.trim())
    setNewName('')
    setNewPrompt('')
    setIsAdding(false)
    loadPrompts()
  }

  const handleEdit = (p) => {
    setEditingId(p.id)
    setEditName(p.name)
    setEditPrompt(p.prompt)
  }

  const handleSaveEdit = async () => {
    if (!editName.trim() || !editPrompt.trim()) return
    await updatePrompt(editingId, editName.trim(), editPrompt.trim())
    setEditingId(null)
    loadPrompts()
  }

  const handleDelete = async (id) => {
    await deletePrompt(id)
    loadPrompts()
  }

  return (
    <div style={{ padding: '8px' }}>
      <div
        style={{
          marginBottom: '8px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <strong>提示词管理</strong>
        <button onClick={() => setIsAdding(true)} style={{ fontSize: '12px' }}>
          + 新增
        </button>
      </div>

      {isAdding && (
        <div
          style={{
            marginBottom: '8px',
            padding: '8px',
            border: '1px solid #ddd',
            borderRadius: '4px',
          }}
        >
          <input
            placeholder="提示词名称"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            style={{ width: '100%', marginBottom: '4px', padding: '4px' }}
          />
          <textarea
            placeholder="提示词内容（可用 {{content}} 表示页面内容，{{lang}} 表示语言）"
            value={newPrompt}
            onChange={(e) => setNewPrompt(e.target.value)}
            rows={3}
            style={{ width: '100%', marginBottom: '4px', padding: '4px', resize: 'vertical' }}
          />
          <button onClick={handleAdd} style={{ marginRight: '4px', fontSize: '12px' }}>
            保存
          </button>
          <button onClick={() => setIsAdding(false)} style={{ fontSize: '12px' }}>
            取消
          </button>
        </div>
      )}

      {prompts.map((p) => (
        <div
          key={p.id}
          style={{
            marginBottom: '6px',
            padding: '6px',
            border: '1px solid #eee',
            borderRadius: '4px',
          }}
        >
          {editingId === p.id ? (
            <>
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                style={{ width: '100%', marginBottom: '4px', padding: '4px' }}
              />
              <textarea
                value={editPrompt}
                onChange={(e) => setEditPrompt(e.target.value)}
                rows={3}
                style={{ width: '100%', marginBottom: '4px', padding: '4px', resize: 'vertical' }}
              />
              <button onClick={handleSaveEdit} style={{ marginRight: '4px', fontSize: '12px' }}>
                保存
              </button>
              <button onClick={() => setEditingId(null)} style={{ fontSize: '12px' }}>
                取消
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '13px', fontWeight: 500 }}>{p.name}</span>
              <div>
                <button
                  onClick={() => handleEdit(p)}
                  style={{ marginRight: '4px', fontSize: '11px' }}
                >
                  编辑
                </button>
                <button
                  onClick={() => handleDelete(p.id)}
                  style={{ fontSize: '11px', color: '#d00' }}
                >
                  删除
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export default PromptsManagePart
