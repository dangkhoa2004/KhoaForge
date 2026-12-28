export const badgeURL = (label: string, logo?: string, color = 'white') =>
  `https://img.shields.io/badge/${label}?style=for-the-badge${logo ? `&logo=${logo}&logoColor=${color}` : ''}`
