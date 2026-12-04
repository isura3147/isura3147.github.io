---
title: From CRA to Webpack: Taking Control of Your Build
description: Moving away from the "zero-config" illusion of Create React App to take full control over your project's build configuration using Webpack.
date: 2026-02-21
medium: https://medium.com/@isura3147/from-cra-to-webpack-taking-control-of-your-build-0fd957b53ca4
---

For years, the official React documentation recommended one tool above all others for spinning up a Single Page Application (SPA): Create React App (CRA). It was the undisputed standard, offering a "zero-configuration" environment that lets developers ignore build tools entirely and just write code.

Today, the landscape has changed. Create React App is now in maintenance mode and no longer recommended for new projects. Webpack still has one of the largest and most mature plugin ecosystems.

One option within the Webpack ecosystem is create-new-webpack-app, a CLI that scaffolds a project with a customizable Webpack configuration.

## Step 1: The Illusion of “Zero-Config”

Let’s build a legacy CRA project to see exactly how it hid the build process. Open your terminal and run:

```
npx create-react-app legacy-cra-app
cd legacy-cra-app
```

Open this project in your code editor. Look at the root directory — there is no webpack.config.js file. So, how is Webpack running?

Open your package.json and look at the "scripts" block. You will see this:

```
"scripts": {
  "start": "react-scripts start",
  "build": "react-scripts build"
}
```

This is the abstraction layer. When you run npm start, you aren't running Webpack directly; you are running a wrapper called react-scripts.

So where is the actual Webpack configuration? To find it, you have to dig deep into your node\_modules folder. In your terminal, run:

```
cat node_modules/react-scripts/config/webpack.config.js | wc -l
```

*(Note: The cat command reads the entire file, and the | wc -l pipe takes that massive wall of text and counts the exact number of lines for you)*

You will see it is several hundred lines long! This massive file is what powers CRA.

You might be thinking: *“If I need to add a custom Webpack plugin — like SVGR to import SVGs as components, or set up custom path aliases — can’t I just edit this file in my node\_modules?”*

**Absolutely not.** The node\_modules folder is ephemeral. If you edit a file there, it will be permanently wiped out the next time a teammate runs npm install or your CI/CD pipeline builds the app.

## Step 2: The “Eject” Cliff

Because you cannot safely edit the hidden config, the community came up with workarounds (like craco or react-app-rewired) just to surgically inject custom plugins. You can see how popular these hacks were by checking their NPM stats:

```
npm info @craco/craco
npm info react-app-rewired
```

If you didn’t want to use hacks, CRA offered one official escape hatch: Ejecting.

```
npm run eject
```

If you type y to execute this, CRA will physically copy that massive webpack.config.js file and a barrage of scripts directly into your project root.

Why is this considered a dreaded “cliff”? It isn’t just about having a messy config file. The true danger is that **you are now cut off from updates.** When Webpack was hidden inside react-scripts, the React team maintained it. If they updated Babel or added a new optimization, you got it for free by updating react-scripts. By ejecting, you sever that tie. You are now solely responsible for maintaining, securing, and updating 800 lines of highly complex build configuration forever, just because you wanted to add a single path alias.

## Step 3: Doing it Right with Create Webpack App

Developers need the speed of a scaffolding tool, but they also need control over their configuration from the start. Enter Create Webpack App.

The *official* executable maintained by the Webpack team is create-new-webpack-app.

Navigate out of your legacy app and run the official command:

```
npx create-new-webpack-app modern-webpack-app
```

Unlike the silent, opinionated CRA installation, this tool works *with* you. You will be greeted by an interactive prompt asking exactly how you want your project built. Here’s a typical setup:

```
? Which of the following JS solutions do you want to use? ES6
? Would you like to use Webpack Dev server? Yes
? Do you want to simplify the creation of HTML files for your bundle? Yes
? Do you want to add PWA support? No
? Which of the following CSS solution do you want to use? CSS only
? Do you want to use PostCSS in your project? No
? Do you want to extract CSS into separate files? No
? Which package manager do you want to use? npm
```

Change directories into your new app and open it up:

```
cd modern-webpack-app
```

Look at your root directory. Right there, in plain sight, is your webpack.config.js. This is the biggest difference from CRA — your build configuration is part of your project from the beginning instead of being hidden inside a toolchain. No black boxes. No react-scripts. No ejecting. You own your build from day one, generated exactly to your specifications.

## Step 4: Under the Hood — Your Configuration, Decoded

If you open the webpack.config.js file generated by create-new-webpack-app, you might be shocked. Instead of the 800-line monstrosity generated by CRA's eject command, you are looking at a clean, perfectly tailored file.

Let’s break down exactly what the CLI just built for you based on your terminal answers.

**The Pipeline: Entry and Output**

```
entry: './src/index.js',
output: {
    path: path.resolve(__dirname, 'dist'),
},
```

Webpack needs to know where your application starts and where to put the final bundle. The CLI automatically sets your entry point to your main JavaScript file. After Webpack analyzes your dependency graph, it bundles your code and emits the compiled assets into the dist/ directory.

**The Translators: Module Rules**

By default, Webpack understands JavaScript, JSON, and a few built-in asset types, but most file types require loaders. Because we selected Babel for modern JavaScript syntax, CSS handling, and HTML generation, the CLI configured the appropriate loaders automatically.

```
module: {
    rules: [
        {
            test: /\.(js|jsx)$/i,
            loader: 'babel-loader',
        },
        {
            test: /\.css$/i,
            use: [stylesHandler,'css-loader'],
        },
        {
            test: /\.(eot|svg|ttf|woff|woff2|png|jpg|gif)$/i,
            type: 'asset',
        },
        {
            test: /\.html$/i,
            use: ['html-loader'],
        },
        // Add your rules for custom modules here
        // Learn more about loaders from https://webpack.js.org/loaders/
    ],
},
```

Instead of searching npm for the right packages, the CLI automatically wired up babel-loader for our JavaScript, css-loader for our styles, asset modules for our images/fonts, and html-loader so Webpack can properly process our HTML files. stylesHandler is defined earlier in the config and switches between style-loader in development and MiniCssExtractPlugin in production.

**The Automation: Plugins**

Because you answered “Yes” to simplifying HTML creation, the CLI automatically injected the perfect plugin for the job:

```
plugins: [
    new HtmlWebpackPlugin({
        template: 'index.html',
    }),

    // Add your plugins here
    // Learn more about plugins from https://webpack.js.org/configuration/plugins/
],
```

The HtmlWebpackPlugin will automatically generate an HTML file in your dist/ folder and dynamically inject the \<script\> tags for your Webpack bundles. Notice the comments left by the maintainers—they aren't hiding the build process; they are actively inviting you to learn and add your own plugins!

**Dynamic Environment Modes**

Finally, instead of exporting a static object, the CLI generates a configuration that exports a *function*:

```
module.exports = () => {
    if (isProduction) {
        config.mode = 'production';
    } else {
        config.mode = 'development';
    }
    return config;
};
```

This configuration sets the mode to production when building for production, enabling Webpack’s built-in optimizations like minification and tree-shaking. If you are developing locally, it sets it to development to keep things fast and easy to debug.

**Conclusion**

Tools with zero-configuration are fantastic for getting a project off the ground, but they often force developers into a tough spot when they eventually need to customize their build pipeline. The ‘black box’ approach works perfectly right up until the moment it doesn’t.

As Create React App moved into maintenance mode, it left a gap for developers who still rely on Webpack’s unmatched ecosystem but don’t want to spend hours writing boilerplate configurations from scratch.

**Create Webpack App** (create-new-webpack-app) fills that void perfectly. It gives you the rapid, interactive setup of a modern CLI, while handing you a clean, readable, and fully controllable webpack.config.js on day one. You get the speed of automation with the power of full ownership.

Don’t wait until your project scales to figure out how your bundler works. For your next Webpack project, drop the legacy templates, run npx create-new-webpack-app, and take control of your build from the very beginning.

Link to Webpack’s documentation : [https://webpack.js.org/](https://webpack.js.org/)
