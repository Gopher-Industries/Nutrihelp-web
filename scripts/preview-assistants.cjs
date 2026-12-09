// Use the frontend's existing CRA toolchain without booting auth or loading .env.
const path = require("node:path");
const { createRequire } = require("node:module");
const fromCRA = createRequire(require.resolve("react-scripts/package.json"));
const fromReactPreset = createRequire(fromCRA.resolve("babel-preset-react-app/package.json"));
const webpack = fromCRA("webpack");
const DevServer = fromCRA("webpack-dev-server");
const HtmlWebpackPlugin = fromCRA("html-webpack-plugin");

const compiler = webpack({
  mode: "development",
  devtool: false,
  entry: path.resolve(__dirname, "../src/routes/Assistants/preview.jsx"),
  resolve: { extensions: [".js", ".jsx"] },
  module: { rules: [
    { test: /\.jsx?$/, exclude: /node_modules/, use: {
      loader: fromCRA.resolve("babel-loader"),
      options: { presets: [fromReactPreset.resolve("@babel/preset-react")] },
    } },
    { test: /\.css$/, use: [fromCRA.resolve("style-loader"), fromCRA.resolve("css-loader")] },
  ] },
  plugins: [new HtmlWebpackPlugin({
    templateContent: '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>NutriHelp · Assistant connections</title></head><body><div id="root"></div></body></html>',
  })],
});

new DevServer({
  host: "127.0.0.1", port: Number(process.env.PORT || 4322),
  static: false, client: false, hot: false, liveReload: false, webSocketServer: false,
}, compiler).start().catch(error => { console.error(error); process.exitCode = 1; });
