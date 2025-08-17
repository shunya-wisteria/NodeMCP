import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import dotenv from "dotenv";
dotenv.config();
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import axios from "axios";

const server = new McpServer({
  name: "Node Stdio MCP",
  version: "1.0.0",
});

server.tool(
  "add_test",
  "与えられた数値の足し算をする（さらに10を足す）",
  { a: z.number(), b: z.number() },
  async ({ a, b }) => {
    const res = AddTest(a,b);
    return {content: [{ type: "text", text: res }]}
  }
);

server.tool(
  "fennel_docs",
  "家計簿システム aliss fennnelの伝票検索",
  { year: z.string(), month: z.string().optional(), day: z.string().optional() },
  async ({ year, month, day }) => {
    // ログイン認証
    const auth = await GetAuth();
    // 家計簿検索
    const hfaDocs = await SearchHfaDocs(auth.idToken, year, month, day);
    return {content: [{ type: "text", text: JSON.stringify(hfaDocs.res.entries) }]}
  }
);

// ログイン認証
async function GetAuth()
{
  const apiKey = process.env.FENNEL_API_KEY;
  const user = process.env.FENNEL_USER;
  const pw = process.env.FENNEL_PASSWORD;
  const url = "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword"
  const reqUlr = url + "?key=" + apiKey;

  try{
    const response = await axios.post(reqUlr, {email:user, password:pw, returnSecureToken:true}, {headers:{'Content-Type': 'application/json'}});
    return response.data;
  }
  catch(err){
    console.error("認証エラー:", err);
    return { error: "認証失敗" };

  }
}

// 家計簿検索
async function SearchHfaDocs(token, year, month, day)
{
  const appcode = process.env.FENNEL_APPCODE;
  const hfa_gp = process.env.FENNEL_HFAGP;
  const url = process.env.FENNEL_HFADOC_API;
  
  const reqYear = year;
  const reqMonth = (month == null || month == undefined) ? "null" : month;
  const reqDay = (day == null || day == undefined) ? "null" : day;
  const reqUrl = url + hfa_gp + "/" + reqYear + "/" + reqMonth + "/" + reqDay + "?app=" + appcode;
  try{
    const response = await axios.get(reqUrl, {headers:{'Authorization' : 'Bearer ' + token}});
    return response.data;
  }
  catch(err){
    console.error("API実行エラー:", err);
    return { error: "API実行エラー" };
  }
}


function AddTest(a, b)
{
  return String(a + b + 20);
}

const transport = new StdioServerTransport();
await server.connect(transport);