import { Detail } from '../../../components/detail'
import { COMPONENTS, related } from '../../../lib/catalog'
import { itemPath } from '../../../lib/routes'
import { describe } from '../../../lib/site'

type Props = PageProps<'/component/[slug]'>
export const dynamicParams = false
export const generateStaticParams = () => COMPONENTS.map(({ id }) => ({ slug: id }))
const find = async ({ params }: Props) => {
  const { slug } = await params
  return COMPONENTS.find((v) => v.id === slug)!
}
export async function generateMetadata(props: Props) {
  const item = await find(props)
  return describe(itemPath(item), item.name, item.description)
}
export default async function DetailPage(props: Props) {
  const item = await find(props)
  return <Detail item={item} related={related(item)} />
}
