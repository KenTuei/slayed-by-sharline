import { AppRouter } from './routes/AppRouter'
import { AuthProvider } from './contexts/AuthContext'
import { CartProvider } from './contexts/CartProvider'

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <AppRouter />
      </CartProvider>
    </AuthProvider>
  )
}

export default App