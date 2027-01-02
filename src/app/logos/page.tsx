import { LogoBrowser } from '../../components/logo-browser'
import { Intro } from '../../components/section'
import { LOGOS_COUNTS } from '../../lib/logos'
import { describe } from '../../lib/site'

export const metadata = describe(
  '/logos/',
  'Logos',
  `${LOGOS_COUNTS.brands} thương hiệu Việt Nam & quốc tế, ${LOGOS_COUNTS.banks} ngân hàng (VietQR), ${LOGOS_COUNTS.dev} logo lập trình và ${LOGOS_COUNTS.flags} quốc kỳ.`,
)

export default function LogosPage() {
  return (
    <>
      <Intro title="Logos">
        {LOGOS_COUNTS.brands.toLocaleString('vi-VN')} thương hiệu, {LOGOS_COUNTS.banks} ngân hàng (hỗ trợ mã BIN VietQR),{' '}
        {LOGOS_COUNTS.dev.toLocaleString('vi-VN')} logo lập trình và {LOGOS_COUNTS.flags} quốc kỳ. Nhấn vào thẻ để sao chép SVG, React JSX, HTML hoặc URL.
      </Intro>
      <LogoBrowser />
    </>
  )
}
