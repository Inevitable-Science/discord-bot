import { Command, TokenHoldersChartZ, TwitterFollowersChartZ } from "../utils/types";
import { AttachmentBuilder, EmbedBuilder, MessageFlags } from "discord.js";
import { ChartJSNodeCanvas } from "chartjs-node-canvas";
import { registerFont } from "canvas";
import { TOKENS, X_ACCOUNTS } from "@/utils/config";
import { ENV } from "@/utils/env";
import { getSuggestedEntryTimestamps, spaceOutEntries, timeAgo } from "@/utils/utils";


const mappedOptions = X_ACCOUNTS.map(acc => {
  return {
    name: `@${acc}`,
    value: acc
  }
});

export const chart: Command = {
  name: "x_followers",
  description: "Display historical X (formerly Twitter) followers data for a selected account.",
  options: [
    {
      name: "username",
      description: "Account username for which you would like to fetch the historical X followers for.",
      type: 3,
      required: true,
      choices: mappedOptions,
    },
  ],
  async execute(interaction, options, member, client) {
    const username = options.getString("username");
    if (!interaction || !username) return;

    //await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.deferReply();

    try {
      // Register custom fonts
      // Place your font files in a 'fonts' folder in your project root
      try {
        registerFont("./src/fonts/Geist.ttf", { family: "Geist", weight: "regular" });
        registerFont("./src/fonts/Geist_Bold.ttf", { family: "Geist", weight: "bold" });
        registerFont("./src/fonts/Optima.ttf", { family: "Optima", weight: "regular" });
        registerFont("./src/fonts/Optima_Bold.ttf", { family: "Optima", weight: "bold" });
      } catch (fontError) {
        console.warn("Custom fonts not found, using fallback fonts");
      }

      // Fetch data from localhost
      const response = await fetch(`${ENV.ANALYTICS_API_URL}/dao/followers/${username}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      const parsed = TwitterFollowersChartZ.parse(data);
      const suggestedTimestamps = getSuggestedEntryTimestamps(parsed.historical_followers);
      const mappedEntries = spaceOutEntries(parsed.historical_followers, suggestedTimestamps);

      // Prepare chart data
      const labels = mappedEntries.map((point: [number, number]) => {
        const date = new Date(point[0]);
        return date.toLocaleDateString();
      });

      const values = mappedEntries.map((point: [number, number]) => point[1]);

      // Create chart with enhanced styling
      const width = 1800;
      const height = 1000;
      const chartJSNodeCanvas = new ChartJSNodeCanvas({ 
        width, 
        height,
        backgroundColour: '#121212'
      });

      // Calculate min/max for better y-axis scaling
      const minValue = Math.min(...values);
      const maxValue = Math.max(...values);
      const padding = (maxValue - minValue) * 0.1;

      const configuration = {
        type: "line" as const,
        data: {
          labels,
          datasets: [
            {
              data: values,
              borderColor: "#fbe8bd",
              backgroundColor: (context: any) => {
                const ctx = context.chart.ctx;
                const gradient = ctx.createLinearGradient(0, 0, 0, height/1.2);
                gradient.addColorStop(0, "#fbe8bd");
                gradient.addColorStop(1, "#1212122f");
                return gradient;
              },
              borderWidth: 3,
              tension: 0.4,
              fill: true,
              pointRadius: 0,
              pointHoverRadius: 6,
              pointBackgroundColor: "#fbe8bd",
              pointBorderColor: "#121212",
              pointBorderWidth: 2,
              pointHoverBackgroundColor: "#ffffff",
              pointHoverBorderColor: "#fbe8bd"
            }
          ]
        },
        options: {
          responsive: false,
          layout: {
            padding: {
              left: 10,
              right: 20,
              top: 8,
              bottom: 15
            }
          },
          plugins: {
            title: {
              display: true,
              text: ` ${username} X Followers`,
              font: {
                size: 48,
                family: "Optima, 'Segoe UI', 'Arial', sans-serif",
                weight: "normal" as const,
              },
              color: "#ffffff",
              padding: {
                top: 20,
                left: 20,
                bottom: 50
              },
              align: "start" as const
            },
            legend: {
              display: false,
            },
            tooltip: {
              backgroundColor: "rgba(0, 0, 0, 0.8)",
              titleColor: "#fbe8bd",
              bodyColor: "#ffffff",
              borderColor: "#fbe8bd",
              borderWidth: 2,
              padding: 12,
              displayColors: false,
              titleFont: {
                size: 18,
                family: "Geist, 'Segoe UI', 'Arial', sans-serif",
                weight: "bold" as const
              },
              bodyFont: {
                family: "Geist, 'Segoe UI', 'Arial', sans-serif",
                size: 18
              }
            }
          },
          scales: {
            x: {
              display: true,
              ticks: {
                color: "#b0b0b0",
                maxRotation: 45,
                minRotation: 45,
                font: {
                  family: "Geist, 'Segoe UI', 'Arial', sans-serif",
                  size: 16
                },
                maxTicksLimit: 15
              },
              grid: {
                color: "rgba(255, 255, 255, 0.1)",
                drawBorder: false
              }
            },
            y: {
              display: true,
              title: {
                display: true,
                text: "Number of Followers",
                color: "#ffffff",
                font: {
                  family: "Geist, 'Segoe UI', 'Arial', sans-serif",
                  size: 22,
                  weight: "normal" as const
                },
                padding: 10
              },
              ticks: {
                color: "#b0b0b0",
                font: {
                  size: 18,
                  family: "Geist, 'Segoe UI', 'Arial', sans-serif",
                },
                callback: function(value: any) {
                  return value.toLocaleString();
                }
              },
              grid: {
                color: "rgba(255, 255, 255, 0.1)",
                drawBorder: false
              },
              min: minValue > padding ? minValue - padding : 0,
              max: maxValue + padding
            }
          }
        }
      };

      const imageBuffer = await chartJSNodeCanvas.renderToBuffer(configuration);
      
      // Load the canvas library to add logos
      const { createCanvas, loadImage: canvasLoadImage } = await import("canvas");
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");
      
      // Draw the chart as background
      const chartImage = await canvasLoadImage(imageBuffer);
      ctx.drawImage(chartImage, 0, 0);
      
      // Add logos
      try {
        const logoHeight = 60; // Adjust size as needed
        const logoWidth = 314;
        const padding = 25;

        // Load and draw right logo from URL
        const rightLogoUrl = "https://cdn.inevitable.science/static/img/branding/logo.svg"; // Replace with your URL
        const rightLogo = await canvasLoadImage(rightLogoUrl);
        ctx.drawImage(rightLogo, width - logoWidth - padding, padding, logoWidth, logoHeight);
      } catch (logoError) {
        console.warn("Logo images not found or failed to load, skipping logos:", logoError);
      }
      
      const finalBuffer = canvas.toBuffer("image/png");
      const attachment = new AttachmentBuilder(finalBuffer, { 
        name: "holders-chart.png" 
      });

      const embed = new EmbedBuilder()
        .setTitle(`Historical @${username} X Followers`)
        .setDescription(`Current Followers: **${mappedEntries[mappedEntries.length - 1][1]}**`)
        .setColor("#828282") // columbia-blue from your color scheme
        .setImage("attachment://holders-chart.png")
        .setTimestamp()
        .setFooter({ text: `Followers last fetched ${timeAgo(mappedEntries[mappedEntries.length - 1][0])}` });

      await interaction.editReply({
        embeds: [embed],
        files: [attachment]
      });

    } catch (error) {
      console.error("Error generating chart:", error);
      await interaction.editReply({
        content: `Failed to generate chart`
      });
    }
  }
};