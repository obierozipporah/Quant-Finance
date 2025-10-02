"use client"

import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"

import { useIsMobile } from "@/hooks/use-mobile"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"

export const description = "An interactive area chart"

const chartData = [
  { date: "2024-04-01", females: 222, males: 150 },
  { date: "2024-04-02", females: 97, males: 180 },
  { date: "2024-04-03", females: 167, males: 120 },
  { date: "2024-04-04", females: 242, males: 260 },
  { date: "2024-04-05", females: 373, males: 290 },
  { date: "2024-04-06", females: 301, males: 340 },
  { date: "2024-04-07", females: 245, males: 180 },
  { date: "2024-04-08", females: 409, males: 320 },
  { date: "2024-04-09", females: 59, males: 110 },
  { date: "2024-04-10", females: 261, males: 190 },
  { date: "2024-04-11", females: 327, males: 350 },
  { date: "2024-04-12", females: 292, males: 210 },
  { date: "2024-04-13", females: 342, males: 380 },
  { date: "2024-04-14", females: 137, males: 220 },
  { date: "2024-04-15", females: 120, males: 170 },
  { date: "2024-04-16", females: 138, males: 190 },
  { date: "2024-04-17", females: 446, males: 360 },
  { date: "2024-04-18", females: 364, males: 410 },
  { date: "2024-04-19", females: 243, males: 180 },
  { date: "2024-04-20", females: 89, males: 150 },
  { date: "2024-04-21", females: 137, males: 200 },
  { date: "2024-04-22", females: 224, males: 170 },
  { date: "2024-04-23", females: 138, males: 230 },
  { date: "2024-04-24", females: 387, males: 290 },
  { date: "2024-04-25", females: 215, males: 250 },
  { date: "2024-04-26", females: 75, males: 130 },
  { date: "2024-04-27", females: 383, males: 420 },
  { date: "2024-04-28", females: 122, males: 180 },
  { date: "2024-04-29", females: 315, males: 240 },
  { date: "2024-04-30", females: 454, males: 380 },
  { date: "2024-05-01", females: 165, males: 220 },
  { date: "2024-05-02", females: 293, males: 310 },
  { date: "2024-05-03", females: 247, males: 190 },
  { date: "2024-05-04", females: 385, males: 420 },
  { date: "2024-05-05", females: 481, males: 390 },
  { date: "2024-05-06", females: 498, males: 520 },
  { date: "2024-05-07", females: 388, males: 300 },
  { date: "2024-05-08", females: 149, males: 210 },
  { date: "2024-05-09", females: 227, males: 180 },
  { date: "2024-05-10", females: 293, males: 330 },
  { date: "2024-05-11", females: 335, males: 270 },
  { date: "2024-05-12", females: 197, males: 240 },
  { date: "2024-05-13", females: 197, males: 160 },
  { date: "2024-05-14", females: 448, males: 490 },
  { date: "2024-05-15", females: 473, males: 380 },
  { date: "2024-05-16", females: 338, males: 400 },
  { date: "2024-05-17", females: 499, males: 420 },
  { date: "2024-05-18", females: 315, males: 350 },
  { date: "2024-05-19", females: 235, males: 180 },
  { date: "2024-05-20", females: 177, males: 230 },
  { date: "2024-05-21", females: 82, males: 140 },
  { date: "2024-05-22", females: 81, males: 120 },
  { date: "2024-05-23", females: 252, males: 290 },
  { date: "2024-05-24", females: 294, males: 220 },
  { date: "2024-05-25", females: 201, males: 250 },
  { date: "2024-05-26", females: 213, males: 170 },
  { date: "2024-05-27", females: 420, males: 460 },
  { date: "2024-05-28", females: 233, males: 190 },
  { date: "2024-05-29", females: 78, males: 130 },
  { date: "2024-05-30", females: 340, males: 280 },
  { date: "2024-05-31", females: 178, males: 230 },
  { date: "2024-06-01", females: 178, males: 200 },
  { date: "2024-06-02", females: 470, males: 410 },
  { date: "2024-06-03", females: 103, males: 160 },
  { date: "2024-06-04", females: 439, males: 380 },
  { date: "2024-06-05", females: 88, males: 140 },
  { date: "2024-06-06", females: 294, males: 250 },
  { date: "2024-06-07", females: 323, males: 370 },
  { date: "2024-06-08", females: 385, males: 320 },
  { date: "2024-06-09", females: 438, males: 480 },
  { date: "2024-06-10", females: 155, males: 200 },
  { date: "2024-06-11", females: 92, males: 150 },
  { date: "2024-06-12", females: 492, males: 420 },
  { date: "2024-06-13", females: 81, males: 130 },
  { date: "2024-06-14", females: 426, males: 380 },
  { date: "2024-06-15", females: 307, males: 350 },
  { date: "2024-06-16", females: 371, males: 310 },
  { date: "2024-06-17", females: 475, males: 520 },
  { date: "2024-06-18", females: 107, males: 170 },
  { date: "2024-06-19", females: 341, males: 290 },
  { date: "2024-06-20", females: 408, males: 450 },
  { date: "2024-06-21", females: 169, males: 210 },
  { date: "2024-06-22", females: 317, males: 270 },
  { date: "2024-06-23", females: 480, males: 530 },
  { date: "2024-06-24", females: 132, males: 180 },
  { date: "2024-06-25", females: 141, males: 190 },
  { date: "2024-06-26", females: 434, males: 380 },
  { date: "2024-06-27", females: 448, males: 490 },
  { date: "2024-06-28", females: 149, males: 200 },
  { date: "2024-06-29", females: 103, males: 160 },
  { date: "2024-06-30", females: 446, males: 400 },
]

const chartConfig = {
  visitors: {
    label: "Visitors",
  },
  females: {
    label: "Females",
    color: "var(--primary)",
  },
  males: {
    label: "Males",
    color: "var(--primary)",
  },
} satisfies ChartConfig

export function ChartAreaInteractive() {
  const isMobile = useIsMobile()
  const [timeRange, setTimeRange] = React.useState("90d")

  React.useEffect(() => {
    if (isMobile) {
      setTimeRange("7d")
    }
  }, [isMobile])

  const filteredData = chartData.filter((item) => {
    const date = new Date(item.date)
    const referenceDate = new Date("2024-06-30")
    let daysToSubtract = 90
    if (timeRange === "30d") {
      daysToSubtract = 30
    } else if (timeRange === "7d") {
      daysToSubtract = 7
    }
    const startDate = new Date(referenceDate)
    startDate.setDate(startDate.getDate() - daysToSubtract)
    return date >= startDate
  })

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Total Employees</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">
            Total for the last 3 months
          </span>
          <span className="@[540px]/card:hidden">Last 3 months</span>
        </CardDescription>
        <CardAction>
          <ToggleGroup
            type="single"
            value={timeRange}
            onValueChange={setTimeRange}
            variant="outline"
            className="hidden *:data-[slot=toggle-group-item]:!px-4 @[767px]/card:flex"
          >
            <ToggleGroupItem value="90d">Last 3 months</ToggleGroupItem>
            <ToggleGroupItem value="30d">Last 30 days</ToggleGroupItem>
            <ToggleGroupItem value="7d">Last 7 days</ToggleGroupItem>
          </ToggleGroup>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger
              className="flex w-40 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden"
              size="sm"
              aria-label="Select a value"
            >
              <SelectValue placeholder="Last 3 months" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="90d" className="rounded-lg">
                Last 3 months
              </SelectItem>
              <SelectItem value="30d" className="rounded-lg">
                Last 30 days
              </SelectItem>
              <SelectItem value="7d" className="rounded-lg">
                Last 7 days
              </SelectItem>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-[250px] w-full"
        >
          <AreaChart data={filteredData}>
            <defs>
              <linearGradient id="fillFemales" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-females)"
                  stopOpacity={1.0}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-females)"
                  stopOpacity={0.1}
                />
              </linearGradient>
              <linearGradient id="fillMales" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-males)"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-males)"
                  stopOpacity={0.1}
                />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={(value) => {
                const date = new Date(value)
                return date.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })
              }}
            />
            <ChartTooltip
              cursor={false}
              defaultIndex={isMobile ? -1 : 10}
              content={
                <ChartTooltipContent
                  labelFormatter={(value) => {
                    return new Date(value).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })
                  }}
                  indicator="dot"
                />
              }
            />
            <Area
              dataKey="males"
              type="natural"
              fill="url(#fillMales)"
              stroke="var(--color-males)"
              stackId="a"
            />
            <Area
              dataKey="females"
              type="natural"
              fill="url(#fillFemales)"
              stroke="var(--color-females)"
              stackId="a"
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
