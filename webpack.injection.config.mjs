// SPDX-License-Identifier: MIT
import baseConfig from './webpack.common.config.mjs'
import { makeLicensePlugin } from './webpack/third-party-licenses.mjs'
import { resolve } from 'path'
import { mergeWithRules } from 'webpack-merge'

const PLUGIN_NAME = 'NativeOnlyPlugin'

/**
 * The injection runs in the page's MAIN world and shares globals with x.com.
 * Fail the build if anything that patches globals (core-js polyfills) sneaks in.
 */
class NativeOnlyPlugin {
  /** @param {import('webpack').Compiler} compiler */
  apply(compiler) {
    compiler.hooks.compilation.tap(PLUGIN_NAME, compilation => {
      compilation.hooks.finishModules.tap(PLUGIN_NAME, modules => {
        for (const module of modules) {
          const resource = module.resource ?? ''
          if (/[\\/]node_modules[\\/]core-js[\\/]/.test(resource)) {
            compilation.errors.push(
              new compiler.webpack.WebpackError(
                `[${PLUGIN_NAME}] injection must not bundle core-js: ${resource}`
              )
            )
          }
        }
      })
    })
  }
}

/**
 * Webpack configuration function
 * @param {Record<string, boolean | string>} env - Environment variables passed to webpack
 * @param {import('webpack').WebpackOptionsNormalized} argv - Webpack CLI arguments
 * @returns {import('webpack').Configuration} Webpack configuration object
 */
export default (env, argv) => {
  return mergeWithRules({
    module: {
      rules: {
        test: 'match',
        use: {
          loader: 'match',
          options: 'replace',
        },
      },
    },
  })(baseConfig(env, argv), {
    name: 'injection',
    entry: {
      inject: resolve('./src/injections/injectFetch.ts'),
    },
    output: {
      // Keep the bundle self-contained: no runtime globals, no chunk loading.
      iife: true,
      chunkLoading: false,
      chunkFormat: false,
      wasmLoading: false,
      workerChunkLoading: false,
    },
    optimization: {
      splitChunks: false,
      runtimeChunk: false,
    },
    module: {
      rules: [
        {
          test: /\.([cm]?ts|tsx)$/,
          use: [
            {
              loader: 'babel-loader',
              // Syntax transforms only. No polyfills, which would patch x.com's globals.
              options: {
                babelrc: false,
                configFile: false,
                presets: [['@babel/preset-env']],
              },
            },
          ],
        },
      ],
    },
    plugins: [new NativeOnlyPlugin(), makeLicensePlugin({ name: 'injection' })],
  })
}
