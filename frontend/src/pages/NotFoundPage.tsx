import { Link } from 'react-router-dom'
import { PlaceholderPage } from '../components/common/PlaceholderPage'

export function NotFoundPage() {
  return (
    <PlaceholderPage
      title="Page not found"
      description={
        <>
          The page you requested may have moved.{' '}
          <Link className="font-semibold underline underline-offset-4" to="/">
            Return to the homepage
          </Link>
          .
        </>
      }
    />
  )
}
