import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import Spinner from './Spinner'

export default function SampleDataButton() {
  const { loadSampleData, friendlyError } = useData()
  const toast = useToast()
  const [loading, setLoading] = useState(false)

  async function handleClick() {
    setLoading(true)
    try {
      await loadSampleData()
      toast('Sample courses and tasks added')
    } catch (err) {
      toast(friendlyError(err), 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <button onClick={handleClick} disabled={loading} className="btn-secondary">
      {loading ? <Spinner className="h-4 w-4" /> : <Sparkles size={16} className="text-indigo-500" />}
      Load sample data
    </button>
  )
}
