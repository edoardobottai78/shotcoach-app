import { useState } from 'react'
import Home from './screens/Home'
import Upload from './screens/Upload'
import Results from './screens/Results'
import History from './screens/History'

export default function App() {
  const [screen, setScreen] = useState('home')
  const [result, setResult] = useState(null)

  const nav = { go: setScreen }

  if (screen === 'upload') {
    return (
      <Upload
        nav={nav}
        onResult={(r) => {
          setResult(r)
          setScreen('results')
        }}
      />
    )
  }
  if (screen === 'results') return <Results result={result} nav={nav} />
  if (screen === 'history') return <History nav={nav} />
  return <Home nav={nav} />
}
