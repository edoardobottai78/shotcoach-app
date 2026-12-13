import { useState, useEffect } from 'react'
import { migrateFromLocalStorage } from './lib/supabase'
import Home from './screens/Home'
import Upload from './screens/Upload'
import Results from './screens/Results'
import History from './screens/History'
import Plan from './screens/Plan'
import PlanLibrary from './screens/PlanLibrary'
import Drone from './screens/Drone'
import DroneResults from './screens/DroneResults'
import Library from './screens/Library'
import Spots from './screens/Spots'
import DroneGuide from './screens/DroneGuide'

export default function App() {
  const [screen, setScreen] = useState('home')

  useEffect(() => {
    migrateFromLocalStorage().catch(console.error)
  }, [])
  const [result, setResult] = useState(null)
  const [droneData, setDroneData] = useState(null)
  const [planData, setPlanData] = useState(null)

  const nav = {
    go: (screen, data) => {
      if (data !== undefined) {
        if (screen === 'droneResults') setDroneData(data)
        else if (screen === 'plan') setPlanData(data)
        else setResult(data)
      } else if (screen === 'plan') {
        setPlanData(null)
      }
      setScreen(screen)
    }
  }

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
  if (screen === 'plan') return <Plan nav={nav} data={planData} />
  if (screen === 'plan-library') return <PlanLibrary nav={nav} />
  if (screen === 'drone') return <Drone nav={nav} />
  if (screen === 'droneResults') return <DroneResults data={droneData} nav={nav} />
  if (screen === 'library') return <Library nav={nav} />
  if (screen === 'spots') return <Spots nav={nav} />
  if (screen === 'drone-guide') return <DroneGuide nav={nav} />
  return <Home nav={nav} />
}
