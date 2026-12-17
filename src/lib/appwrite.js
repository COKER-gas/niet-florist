import { Account, Client, ID, Permission, Role, Storage, TablesDB } from 'appwrite'

export const APPWRITE_ENDPOINT = 'https://sgp.cloud.appwrite.io/v1'
export const APPWRITE_PROJECT_ID = '6b23dcd400046334a356'
export const DATABASE_ID = '6b23e5da002c89c7d5b0'
export const ADMIN_USER_ID = '6b23f1ce0006aa8e028a'

export const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID)

export const account = new Account(client)
export const tablesDB = new TablesDB(client)
export const storage = new Storage(client)
export { ID, Permission, Role }
