import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import Sidenotes from "./quartz/components/Sidenotes"

const config = await loadQuartzConfig()
export default config

export const layout = await loadQuartzLayout({
  byPageType: {
    content: {
      afterBody: [Sidenotes()],
    },
  },
})
