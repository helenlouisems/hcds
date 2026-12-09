import {defineCliConfig} from 'sanity/cli'

export default defineCliConfig({
  api: {projectId: 'w56rlah1', dataset: 'production'},
  project: {basePath: '/studio'},
})
